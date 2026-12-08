/**
 * A bulk action that asks first, in a real browser: Apply with too few
 * rows ticked says so and sends nothing; with enough it asks, with the
 * count and the top row's name, and sends only when the answer is yes,
 * from the bottom Apply as from the top; an action that asks nothing is
 * sent at once. The list and the settings are drawn by the package
 * (lists.php), the script is the build.
 *
 * Run:
 *   npm run test:browser
 *
 * Environment:
 *   PHP_BINARY   The PHP that draws the list (default `php`).
 *   WP_CORE_DIR  The WordPress whose stylesheets are used.
 *   PW_CHANNEL   The browser channel (default `chrome`).
 */
import { test, expect } from '@playwright/test';
import { built, drawn, rows, screen } from './lists.mjs';

const SITE = 'https://example.test/';

/**
 * A bulk-action bar, as core draws one above and below a list.
 *
 * @param {string} name `top` or `bottom`.
 * @return {string} The bar.
 */
const picker = (
	name
) => `<div class="tablenav ${ name }"><div class="alignleft actions bulkactions">
	<select name="${ 'top' === name ? 'action' : 'action2' }">
	<option value="-1">Bulk actions</option>
	<option value="merge">Merge into the first ticked</option>
	<option value="delete">Delete</option>
	<option value="archive">Archive</option>
	</select>
	<input type="submit" id="${ 'top' === name ? 'doaction' : 'doaction2' }" class="button action" value="Apply">
	</div></div>`;

const page = screen(
	`<form method="post" action="${ SITE }bulk">
	${ picker( 'top' ) }
	<table class="wp-list-table widefat fixed striped"><tbody id="the-list">
	${ rows( [ 'Drums', 'Bass', 'Keys' ] ) }
	</tbody></table>
	${ picker( 'bottom' ) }
	</form>`,
	built( 'bulk-confirm', drawn.bulk )
);

/**
 * Open the list, keeping each form post it sends and each dialog it shows.
 *
 * @param {import('@playwright/test').Page} browser The page.
 * @param {boolean}                         accept  The answer to a question.
 * @return {Promise<{sent: string[], dialogs: Object[]}>} What happened.
 */
async function open( browser, accept = true ) {
	const sent = [];
	const dialogs = [];

	await browser.route( `${ SITE }**`, ( route ) => {
		const request = route.request();

		if ( 'POST' === request.method() ) {
			sent.push( request.postData() );

			return route.fulfill( { contentType: 'text/html', body: 'Done' } );
		}

		return route.fulfill( { contentType: 'text/html', body: page } );
	} );

	browser.on( 'dialog', ( dialog ) => {
		dialogs.push( { type: dialog.type(), message: dialog.message() } );

		return accept ? dialog.accept() : dialog.dismiss();
	} );

	await browser.goto( SITE );

	return { sent, dialogs };
}

/**
 * Tick rows by title.
 *
 * @param {import('@playwright/test').Page} browser The page.
 * @param {string[]}                        names   The rows.
 */
async function tick( browser, names ) {
	for ( const name of names ) {
		await browser.getByLabel( `Select ${ name }` ).check();
	}
}

test( 'too few ticked: says why and sends nothing', async ( {
	page: browser,
} ) => {
	const { sent, dialogs } = await open( browser );

	await tick( browser, [ 'Bass' ] );
	await browser.locator( 'select[name="action"]' ).selectOption( 'merge' );
	await browser.locator( '#doaction' ).click();

	await expect.poll( () => dialogs.length ).toBe( 1 );
	expect( dialogs[ 0 ] ).toEqual( {
		type: 'alert',
		message: 'Tick two or more collections to merge them.',
	} );
	await browser.waitForTimeout( 300 );
	expect( sent ).toEqual( [] );
	await expect( browser.locator( '#the-list' ) ).toBeVisible();
} );

test( 'asks with the count and the top row, and No sends nothing', async ( {
	page: browser,
} ) => {
	const { sent, dialogs } = await open( browser, false );

	await tick( browser, [ 'Keys', 'Bass' ] );
	await browser.locator( 'select[name="action"]' ).selectOption( 'merge' );
	await browser.locator( '#doaction' ).click();

	await expect.poll( () => dialogs.length ).toBe( 1 );
	expect( dialogs[ 0 ] ).toEqual( {
		type: 'confirm',
		message: 'Merge the 2 ticked collections into “Bass”?',
	} );
	await browser.waitForTimeout( 300 );
	expect( sent ).toEqual( [] );
} );

test( 'Yes, from the bottom Apply, sends the form', async ( {
	page: browser,
} ) => {
	const { sent, dialogs } = await open( browser, true );

	await tick( browser, [ 'Drums' ] );
	await browser.locator( 'select[name="action2"]' ).selectOption( 'delete' );
	await browser.locator( '#doaction2' ).click();

	await expect.poll( () => sent.length ).toBe( 1 );
	expect( dialogs ).toEqual( [
		{ type: 'confirm', message: 'Are you sure?' },
	] );
	expect( sent[ 0 ] ).toContain( 'action2=delete' );
	expect( sent[ 0 ] ).toContain( 'ids%5B%5D=11' );
} );

test( 'an action that asks nothing is sent at once', async ( {
	page: browser,
} ) => {
	const { sent, dialogs } = await open( browser );

	await tick( browser, [ 'Keys' ] );
	await browser.locator( 'select[name="action"]' ).selectOption( 'archive' );
	await browser.keyboard.press( 'Tab' );
	await browser.locator( '#doaction' ).press( 'Enter' );

	await expect.poll( () => sent.length ).toBe( 1 );
	expect( dialogs ).toEqual( [] );
	expect( sent[ 0 ] ).toContain( 'action=archive' );
} );
