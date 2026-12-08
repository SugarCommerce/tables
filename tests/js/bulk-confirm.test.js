/**
 * Asking before a bulk action: the question with the count and the first
 * ticked row's name, too few ticked said and stopped, other actions left
 * alone.
 */

import { beforeEach, expect, test } from 'vitest';

import { bindBulkConfirm, decide } from '../../assets/js/bulk-confirm/ask';

const ACTIONS = {
	merge: {
		confirm: 'Merge the %1$s ticked into “%2$s”?',
		min: 2,
		tooFew: 'Tick two or more.',
	},
	delete: { confirm: 'Delete the %s ticked?' },
};

let asked;
let answer;

/**
 * Where alert() and confirm() are, writing down what was said.
 */
const win = {
	alert: ( text ) => asked.push( [ 'alert', text ] ),
	confirm: ( text ) => {
		asked.push( [ 'confirm', text ] );
		return answer;
	},
};

/**
 * A list of three rows, the named ones ticked, and its Apply pressed.
 *
 * @param {string}   action The bulk action chosen.
 * @param {string[]} ticked The rows ticked, by name.
 * @return {boolean} Whether the form was sent.
 */
const apply = ( action, ticked ) => {
	const row = ( name ) =>
		`<tr><th class="check-column"><input type="checkbox"${
			ticked.includes( name ) ? ' checked' : ''
		}></th><td class="column-primary"><strong><a class="row-title">${ name }</a></strong></td></tr>`;

	document.body.innerHTML = `<div class="wrap"><form><select name="action"><option value="${ action }" selected>x</option></select><input type="submit" id="doaction"><table><tbody id="the-list">${ row(
		'Chill'
	) }${ row( 'Lo-Fi' ) }${ row( 'Vocals' ) }</tbody></table></form></div>`;

	bindBulkConfirm( document.querySelector( '.wrap' ), ACTIONS, win );

	const form = document.querySelector( 'form' );
	const event = new window.SubmitEvent( 'submit', {
		cancelable: true,
		submitter: document.getElementById( 'doaction' ),
	} );

	return form.dispatchEvent( event );
};

beforeEach( () => {
	asked = [];
	answer = true;
} );

test( 'a merge asks with how many and the one kept, the first ticked', () => {
	answer = false;

	expect( apply( 'merge', [ 'Lo-Fi', 'Vocals' ] ) ).toBe( false );
	expect( asked ).toEqual( [
		[ 'confirm', 'Merge the 2 ticked into “Lo-Fi”?' ],
	] );

	answer = true;
	expect( apply( 'merge', [ 'Chill', 'Vocals' ] ) ).toBe( true );
} );

test( 'too few ticked is said, and nothing is sent', () => {
	expect( apply( 'merge', [ 'Chill' ] ) ).toBe( false );
	expect( asked ).toEqual( [ [ 'alert', 'Tick two or more.' ] ] );
} );

test( 'a bare %s is the count; an action that asks nothing is sent', () => {
	answer = false;
	expect( apply( 'delete', [ 'Chill', 'Lo-Fi', 'Vocals' ] ) ).toBe( false );
	expect( asked ).toEqual( [ [ 'confirm', 'Delete the 3 ticked?' ] ] );

	asked = [];
	expect( apply( 'archive', [ 'Chill' ] ) ).toBe( true );
	expect( asked ).toEqual( [] );
} );

test( 'nothing ticked asks nothing: the list says so itself', () => {
	expect( decide( ACTIONS.delete, [] ) ).toBe( null );
	expect( decide( undefined, [ document.body ] ) ).toBe( null );
} );
