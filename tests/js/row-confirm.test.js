/**
 * A row action's question (Support\Confirm): the link's words, red only
 * where it says so, and the answer added to the address once, on yes.
 */

import { expect, test } from 'vitest';

import { questionFor, withAnswer } from '../../assets/js/row-confirm/question';

/**
 * A link as Confirm::attributes() draws one.
 *
 * @param {string} attributes Its data attributes.
 * @return {HTMLAnchorElement} The link.
 */
const link = ( attributes ) => {
	document.body.innerHTML = `<a href="/wp-admin/admin.php?page=o&action=refund&item=5" ${ attributes }>Refund</a>`;

	return document.querySelector( 'a' );
};

test( 'the question, yes in the link’s words, the copy’s Cancel', () => {
	const asked = questionFor(
		link(
			'data-sugarcommerce-confirm="Refund Kit?" data-sugarcommerce-confirm-answer="confirmed"'
		),
		{ cancel: 'Keep it' }
	);

	expect( asked ).toMatchObject( {
		title: 'Refund Kit?',
		accept: 'Refund',
		cancel: 'Keep it',
		danger: false,
	} );
} );

test( 'yes adds the answer; a link that carries none gets none', () => {
	const answers = link(
		'data-sugarcommerce-confirm="Refund Kit?" data-sugarcommerce-confirm-answer="confirmed" data-sugarcommerce-confirm-danger="1"'
	);
	const asked = questionFor( answers );

	expect( asked.danger ).toBe( true );
	asked.onAccept( answers );
	expect( answers.getAttribute( 'href' ) ).toBe(
		'/wp-admin/admin.php?page=o&action=refund&item=5&confirmed=1'
	);

	expect(
		questionFor( link( 'data-sugarcommerce-confirm="Leave?"' ) ).onAccept
	).toBeUndefined();
	expect( questionFor( link( '' ) ) ).toBeNull();
} );

test( 'the answer goes in once, before a fragment', () => {
	expect( withAnswer( '/x', 'confirmed' ) ).toBe( '/x?confirmed=1' );
	expect( withAnswer( '/x?a=1#top', 'confirmed' ) ).toBe(
		'/x?a=1&confirmed=1#top'
	);
	expect( withAnswer( '/x?confirmed=1', 'confirmed' ) ).toBe(
		'/x?confirmed=1'
	);
} );
