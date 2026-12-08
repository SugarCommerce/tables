/**
 * Asking before a bulk action runs (Support\BulkConfirm): its `confirm`,
 * with how many rows are ticked and the first one's name, and its `min`,
 * the fewest it can be applied to.
 */

import { fill } from '../lib/text';

/**
 * What a row is called: its title, as the list draws it.
 *
 * @param {Element} row The row.
 * @return {string} Its name.
 */
export function nameOf( row ) {
	const title = row.querySelector(
		'.row-title, .column-primary strong, .column-primary a'
	);

	return title ? title.textContent.trim() : '';
}

/**
 * What to do about a bulk action about to be applied to some rows.
 *
 * @param {Object|undefined} action The action's settings: `confirm`, `min`, `tooFew`.
 * @param {Element[]}        ticked The ticked rows, top first.
 * @return {{tell: string}|{ask: string}|null} Something to say and stop,
 *                                             a question, or nothing.
 */
export function decide( action, ticked ) {
	if ( ! action || ! ticked.length ) {
		return null;
	}

	if ( action.min && ticked.length < action.min ) {
		return { tell: action.tooFew || '' };
	}

	if ( action.confirm ) {
		return {
			ask: fill(
				action.confirm,
				String( ticked.length ),
				nameOf( ticked[ 0 ] )
			),
		};
	}

	return null;
}

/**
 * Ask on the list's form as its Apply buttons are pressed.
 *
 * @param {Element} root    The screen.
 * @param {Object}  actions The bulk actions that ask, by key.
 * @param {Window}  win     Where alert() and confirm() are.
 */
export function bindBulkConfirm( root, actions, win = window ) {
	const list = root.querySelector( '#the-list' );
	const form = list ? list.closest( 'form' ) : null;

	if ( ! form ) {
		return;
	}

	form.addEventListener( 'submit', ( event ) => {
		const pressed = event.submitter;

		if (
			! pressed ||
			! [ 'doaction', 'doaction2' ].includes( pressed.id )
		) {
			return;
		}

		const picker = form.querySelector(
			'doaction2' === pressed.id
				? 'select[name="action2"]'
				: 'select[name="action"]'
		);
		const ticked = Array.from( list.children ).filter( ( row ) => {
			const box = row.querySelector( '.check-column input' );

			return box && box.checked;
		} );
		const answer = decide( actions[ picker ? picker.value : '' ], ticked );

		if ( ! answer ) {
			return;
		}

		if ( 'tell' in answer ) {
			event.preventDefault();

			win.alert( answer.tell );

			return;
		}

		if ( ! win.confirm( answer.ask ) ) {
			event.preventDefault();
		}
	} );
}
