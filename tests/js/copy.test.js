/**
 * The copy cell's button.
 */

import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock( '@wordpress/a11y', () => ( { speak: vi.fn() } ) );

import { speak } from '@wordpress/a11y';
import { copyText, watchCopyButtons } from '../../assets/js/copy';

describe( 'copy cell', () => {
	beforeEach( () => {
		document.body.innerHTML =
			'<span class="sugarcommerce-copy"><code>SAVE20</code><button class="sugarcommerce-copy__button" data-copy="SAVE20" data-copied="Copied"><svg class="sugarcommerce-copy__icon"></svg></button></span>';
		Object.defineProperty( window, 'isSecureContext', {
			value: true,
			configurable: true,
		} );
		Object.defineProperty( window.navigator, 'clipboard', {
			value: { writeText: vi.fn( () => Promise.resolve() ) },
			configurable: true,
		} );
		speak.mockClear();
	} );

	test( 'copies what the button carries, shows the tick and says so', async () => {
		watchCopyButtons( document );
		const button = document.querySelector( 'button' );

		button
			.querySelector( 'svg' )
			.dispatchEvent( new MouseEvent( 'click', { bubbles: true } ) );
		await Promise.resolve();
		await Promise.resolve();

		expect( window.navigator.clipboard.writeText ).toHaveBeenCalledWith(
			'SAVE20'
		);
		expect( button.classList.contains( 'is-copied' ) ).toBe( true );
		expect( speak ).toHaveBeenCalledWith( 'Copied' );
	} );

	test( 'falls back to a selected textarea where the clipboard is not allowed', async () => {
		Object.defineProperty( window, 'isSecureContext', {
			value: false,
			configurable: true,
		} );
		document.execCommand = vi.fn( () => true );

		await expect( copyText( 'KEY-1' ) ).resolves.toBe( true );
		expect( document.execCommand ).toHaveBeenCalledWith( 'copy' );
		expect( document.querySelector( 'textarea' ) ).toBeNull();
	} );

	test( 'a click heard by two copies of the library is copied once', async () => {
		watchCopyButtons( document );
		watchCopyButtons( document );

		document
			.querySelector( 'button' )
			.dispatchEvent( new MouseEvent( 'click', { bubbles: true } ) );
		await Promise.resolve();
		await Promise.resolve();

		expect( window.navigator.clipboard.writeText ).toHaveBeenCalledTimes(
			1
		);
	} );
} );
