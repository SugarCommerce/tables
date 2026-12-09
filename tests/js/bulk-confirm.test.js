/**
 * Asking before a bulk action: the question with the count and the first
 * ticked row's name, in the action's words, sent with its Apply on yes;
 * too few ticked said in a notice and stopped; other actions left alone.
 */

import { beforeEach, expect, test } from 'vitest';

import {
	bindBulkConfirm,
	decide,
	tell,
} from '../../assets/js/bulk-confirm/ask';

const ACTIONS = {
	merge: {
		confirm: 'Merge the %1$s ticked into “%2$s”?',
		min: 2,
		tooFew: 'Tick two or more.',
		accept: 'Merge them',
	},
	delete: { confirm: 'Delete the %s ticked?', danger: true },
};

let asked;
let answer;
let sent;

/**
 * The dialog's ask(), writing down what was asked and answering `answer`.
 *
 * @param {Object} options What it was asked.
 * @return {Promise<boolean>} The answer.
 */
const ask = ( options ) => {
	asked.push( options );

	return Promise.resolve( answer );
};

/**
 * Let the answer arrive and the form be sent again.
 *
 * @return {Promise} Settled after a turn.
 */
const settle = () => new Promise( ( resolve ) => setTimeout( resolve, 0 ) );

/**
 * A list of three rows, the named ones ticked, and its Apply pressed.
 *
 * @param {string}   action The bulk action chosen.
 * @param {string[]} ticked The rows ticked, by name.
 * @return {Promise<string[]>} The Apply each send was made with.
 */
const apply = async ( action, ticked ) => {
	const row = ( name ) =>
		`<tr><th class="check-column"><input type="checkbox"${
			ticked.includes( name ) ? ' checked' : ''
		}></th><td class="column-primary"><strong><a class="row-title">${ name }</a></strong></td></tr>`;

	document.body.innerHTML = `<div class="wrap"><hr class="wp-header-end"><form><select name="action"><option value="${ action }" selected>Do ${ action }</option></select><input type="submit" id="doaction"><table><tbody id="the-list">${ row(
		'Chill'
	) }${ row( 'Lo-Fi' ) }${ row( 'Vocals' ) }</tbody></table></form></div>`;

	bindBulkConfirm(
		document.querySelector( '.wrap' ),
		ACTIONS,
		{ cancel: 'Keep them' },
		ask
	);

	const form = document.querySelector( 'form' );

	sent = [];

	// What the browser would send: a submit nothing stopped.
	form.addEventListener( 'submit', ( event ) => {
		if ( ! event.defaultPrevented ) {
			sent.push( event.submitter ? event.submitter.id : '' );
		}

		event.preventDefault();
	} );

	form.requestSubmit( document.getElementById( 'doaction' ) );
	await settle();

	return sent;
};

beforeEach( () => {
	asked = [];
	answer = true;
} );

test( 'a merge asks with how many and the one kept, in its own words', async () => {
	answer = false;

	expect( await apply( 'merge', [ 'Lo-Fi', 'Vocals' ] ) ).toEqual( [] );
	expect( asked ).toEqual( [
		{
			title: 'Merge the 2 ticked into “Lo-Fi”?',
			accept: 'Merge them',
			cancel: 'Keep them',
			danger: false,
		},
	] );

	answer = true;
	expect( await apply( 'merge', [ 'Chill', 'Vocals' ] ) ).toEqual( [
		'doaction',
	] );
} );

test( 'too few ticked is said in a notice, and nothing is sent', async () => {
	expect( await apply( 'merge', [ 'Chill' ] ) ).toEqual( [] );
	expect( asked ).toEqual( [] );

	const notice = document.querySelector( '.sugarcommerce-bulk-notice' );

	expect( notice.textContent ).toBe( 'Tick two or more.' );
	expect( notice.getAttribute( 'role' ) ).toBe( 'alert' );
	expect( notice.nextElementSibling.tagName ).toBe( 'FORM' );

	// Said again: the one notice, not two.
	tell( document.querySelector( 'form' ), 'Again.' );
	expect(
		document.querySelectorAll( '.sugarcommerce-bulk-notice' )
	).toHaveLength( 1 );
} );

test( 'a bare %s is the count, yes is the option, red for a delete', async () => {
	answer = false;
	expect( await apply( 'delete', [ 'Chill', 'Lo-Fi', 'Vocals' ] ) ).toEqual(
		[]
	);
	expect( asked ).toEqual( [
		{
			title: 'Delete the 3 ticked?',
			accept: 'Do delete',
			cancel: 'Keep them',
			danger: true,
		},
	] );

	asked = [];
	expect( await apply( 'archive', [ 'Chill' ] ) ).toEqual( [ 'doaction' ] );
	expect( asked ).toEqual( [] );
} );

test( 'nothing ticked asks nothing: the list says so itself', () => {
	expect( decide( ACTIONS.delete, [] ) ).toBe( null );
	expect( decide( undefined, [ document.body ] ) ).toBe( null );
} );
