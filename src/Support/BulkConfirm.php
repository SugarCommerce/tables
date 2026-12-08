<?php
/**
 * Asking Before a Bulk Action
 *
 * @package     SugarCommerce\Tables
 * @copyright   Copyright (c) 2026, ArrayPress Limited
 * @license     GPL2+
 * @since       1.0.0
 */

declare( strict_types=1 );

namespace SugarCommerce\Tables\Support;

use SugarCommerce\Plugin\Assets;
use SugarCommerce\Tables\Utils\Runtime;

/**
 * A bulk action that asks before it runs, or that needs a few rows ticked:
 *
 *     'bulk_actions' => [
 *         'merge'  => [
 *             'label'   => 'Merge into the first ticked',
 *             'confirm' => 'Merge the %1$s ticked collections into “%2$s”?',
 *             'min'     => 2,
 *             'too_few' => 'Tick two or more collections to merge them.',
 *         ],
 *         'delete' => [ 'label' => 'Delete', 'confirm' => 'Delete the %s ticked collections?' ],
 *     ],
 *
 * `confirm` is asked as Apply is pressed, with `%1$s` (or a bare `%s`) the
 * number ticked and `%2$s` the name of the first, top of the list -- the
 * one a merge keeps; `true` asks "Are you sure?". With fewer than `min`
 * ticked, `too_few` is said and nothing is sent. A list can be reordered,
 * so the first is read from the page, not the request.
 *
 * Asked by a script (`bulk-confirm`), loaded only for a list with such an
 * action: a bulk action is a form post, with nowhere on the server to
 * ask.
 *
 * @since 1.0.0
 */
final class BulkConfirm {

	/**
	 * The bulk actions that ask, as the script reads them.
	 *
	 * @param array<string, mixed> $config The table's configuration.
	 *
	 * @return array<string, array{confirm?: string, min?: int, tooFew?: string}>
	 * @since 1.0.0
	 */
	public static function actions( array $config ): array {
		$actions = [];

		foreach ( (array) ( $config['bulk_actions'] ?? [] ) as $key => $action ) {
			if ( ! is_array( $action ) ) {
				continue;
			}

			$asks = [];

			if ( ! empty( $action['confirm'] ) ) {
				$asks['confirm'] = is_string( $action['confirm'] ) ? $action['confirm'] : __( 'Are you sure?', 'sugarcommerce' );
			}

			if ( (int) ( $action['min'] ?? 0 ) > 1 ) {
				$asks['min']    = (int) $action['min'];
				$asks['tooFew'] = (string) ( $action['too_few'] ?? sprintf(
					/* translators: %d: how many rows have to be ticked. */
					__( 'Tick at least %d to do this.', 'sugarcommerce' ),
					(int) $action['min']
				) );
			}

			if ( [] !== $asks ) {
				$actions[ (string) $key ] = $asks;
			}
		}

		return $actions;
	}

	/**
	 * Load the script with what it asks, for a list that has anything to.
	 *
	 * @param array<string, mixed> $config The table's configuration.
	 *
	 * @return void
	 * @since 1.0.0
	 */
	public static function enqueue( array $config ): void {
		$actions = self::actions( $config );

		if ( [] === $actions ) {
			return;
		}

		$handle = Runtime::handle( 'bulk-confirm' );

		Assets::enqueue_built_script( $handle, __FILE__, 'bulk-confirm' );
		ScriptConfig::attach( $handle, [ 'actions' => $actions ] );
	}
}
