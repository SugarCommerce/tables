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

/**
 * A row action that asks before it acts: `'confirm' => 'Refund £33.99 to
 * Sven Thomas?'`, or a callable given the row.
 *
 * The question used to be the link's `onclick` alone, so it was only ever
 * asked of a browser running the script: the link itself did the thing,
 * and a page opened from history, a link copied out of the source or a
 * browser with scripts off acted at a click. So the server asks too. The
 * link carries no answer; the dialog's OK adds `confirmed=1` on the way
 * out, and an action that declared a question is not carried out without
 * it. Arriving without it -- no script -- is the same question as a page,
 * with the action as a button and a way back to the list.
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
	 * The link's attribute that asks, and answers on the way out.
	 *
	 * @param string $question What to ask.
	 *
	 * @return string An attribute with a leading space, escaped; empty for no question.
	 * @since 1.0.0
	 */
	public static function onclick( string $question ): string {
		if ( '' === $question ) {
			return '';
		}

		// esc_js() escapes for an attribute as well as for the string,
		// which is why the ampersand is written as the entity it decodes from.
		return sprintf(
			' onclick="if(!window.confirm(\'%1$s\')){return false;}this.href+=\'&amp;%2$s=1\';"',
			esc_js( $question ),
			self::ARG
		);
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
