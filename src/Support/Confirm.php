<?php
/**
 * Asking First
 *
 * @package     SugarCommerce\Tables
 * @copyright   Copyright (c) 2026, ArrayPress Limited
 * @license     GPL2+
 * @since       1.0.0
 */

declare( strict_types=1 );

namespace SugarCommerce\Tables\Support;

use SugarCommerce\Fields\Dialog;
use SugarCommerce\Plugin\Assets;
use SugarCommerce\Tables\Utils\Runtime;

/**
 * A row action that asks before it acts: `'confirm' => 'Refund £33.99 to
 * Sven Thomas?'`, or a callable given the row.
 *
 * The question used to be the link's `onclick` alone, so it was only ever
 * asked of a browser running the script: the link itself did the thing,
 * and a page opened from history, a link copied out of the source or a
 * browser with scripts off acted at a click. So the server asks too. The
 * link carries its question (`data-sugarcommerce-confirm`) and no answer;
 * the row-confirm script asks it in the page, with sugarcommerce/fields'
 * dialog -- yes in the link's own words, red for an action that takes
 * something away -- and its yes adds `confirmed=1` on the way out. An
 * action that declared a question is not carried out without it. Arriving
 * without it -- no script -- is the same question as a page, with the
 * action as a button and a way back to the list.
 *
 * The answer is not a secret. The nonce is what stops a forged request;
 * this stops a slip.
 *
 * @since 1.0.0
 */
final class Confirm {

	/**
	 * The query argument the answer rides in.
	 */
	public const string ARG = 'confirmed';

	/**
	 * What a row's link asks, from an action's `confirm`.
	 *
	 * @param mixed $confirm The action's `confirm`: a string, a callable given
	 *                       the row, or `true` for "Are you sure?".
	 * @param mixed $item    The row.
	 *
	 * @return string Plain text; empty for an action that does not ask.
	 * @since 1.0.0
	 */
	public static function question( mixed $confirm, mixed $item ): string {
		if ( empty( $confirm ) ) {
			return '';
		}

		if ( is_callable( $confirm ) ) {
			return trim( (string) call_user_func( $confirm, $item ) );
		}

		return is_string( $confirm ) ? trim( $confirm ) : __( 'Are you sure?', 'sugarcommerce' );
	}

	/**
	 * Whether the row-confirm script and the dialog's look are enqueued.
	 *
	 * @var bool
	 */
	private static bool $enqueued = false;

	/**
	 * The link's attributes that ask in the page, and load what asks.
	 *
	 * @param string $question What to ask.
	 * @param bool   $answers  Whether yes carries `confirmed=1` to the server,
	 *                         which asks again without it (a handler action).
	 * @param bool   $danger   Whether the action takes something away: a red yes.
	 *
	 * @return string Attributes with a leading space, escaped; empty for no question.
	 * @since 1.0.0
	 */
	public static function attributes( string $question, bool $answers = true, bool $danger = false ): string {
		if ( '' === $question ) {
			return '';
		}

		self::enqueue();

		return sprintf( ' data-sugarcommerce-confirm="%s"', esc_attr( $question ) )
			. ( $answers ? sprintf( ' data-sugarcommerce-confirm-answer="%s"', esc_attr( self::ARG ) ) : '' )
			. ( $danger ? ' data-sugarcommerce-confirm-danger="1"' : '' );
	}

	/**
	 * Whether an action takes something away: its `danger`, or else a
	 * `delete` or `trash` key.
	 *
	 * @param array<string, mixed> $action The action.
	 * @param string               $key    Its key.
	 *
	 * @return bool
	 * @since 1.0.0
	 */
	public static function danger( array $action, string $key ): bool {
		return (bool) ( $action['danger'] ?? in_array( $key, [ 'delete', 'trash' ], true ) );
	}

	/**
	 * The script that asks and the look of its question, once a request.
	 *
	 * @return void
	 * @since 1.0.0
	 */
	private static function enqueue(): void {
		if ( self::$enqueued || ! function_exists( 'wp_enqueue_script' ) ) {
			return;
		}

		self::$enqueued = true;

		Assets::enqueue_built_script( Runtime::handle( 'row-confirm' ), __FILE__, 'row-confirm' );
		ScriptConfig::attach( Runtime::handle( 'row-confirm' ), [ 'words' => [ 'cancel' => __( 'Cancel', 'sugarcommerce' ) ] ] );
		wp_enqueue_style( Dialog::style() );
	}

	/**
	 * Whether the request carries the answer.
	 *
	 * @return bool
	 * @since 1.0.0
	 */
	public static function given(): bool {
		return '1' === Request::text( self::ARG );
	}

	/**
	 * Ask on a page of its own, for a request that arrived without the
	 * answer: the question, the action as a button, and the way back.
	 *
	 * @param string                $question What to ask.
	 * @param string                $label    What the button says: the action's own label.
	 * @param string                $back     The list.
	 * @param array<string, string> $args     What the action's link carried: `action`,
	 *                                        `item`, `_wpnonce`.
	 *
	 * @return void Never returns.
	 * @since 1.0.0
	 */
	public static function ask( string $question, string $label, string $back, array $args ): void {
		$url = add_query_arg( array_map( 'rawurlencode', $args + [ self::ARG => '1' ] ), $back );

		wp_die(
			sprintf(
				'<p>%1$s</p><p><a class="button button-primary" href="%2$s">%3$s</a> <a class="button" href="%4$s">%5$s</a></p>',
				esc_html( $question ),
				esc_url( $url ),
				esc_html( $label ),
				esc_url( $back ),
				esc_html__( 'Cancel', 'sugarcommerce' )
			),
			esc_html( $label ),
			[ 'response' => 200 ]
		);
	}
}
