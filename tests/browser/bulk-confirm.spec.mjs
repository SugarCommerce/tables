/**
 * A bulk action that asks first, in a real browser: Apply with too few
 * rows ticked says so in a notice and sends nothing; with enough it asks
 * in the page (sugarcommerce/fields' dialog), with the count and the top
 * row's name and yes in the action's words, and sends only when the
 * answer is yes, from the bottom Apply as from the top; Escape is no; an
 * action that asks nothing is sent at once. The browser's own boxes are
 * never shown. The list and the settings are drawn by the package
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
 * Open the list, keeping each form post it sends and each box the browser
 * itself shows (there should be none).
 *
 * @param {import('@playwright/test').Page} browser The page.
 * @return {Promise<{sent: string[], boxes: Object[]}>} What happened.
 */
async function open( browser ) {
	const sent = [];
	const boxes = [];

	await browser.route( `${ SITE }**`, ( route ) => {
		const request = route.request();

		if ( 'POST' === request.method() ) {
			sent.push( request.postData() );

			return route.fulfill( { contentType: 'text/html', body: 'Done' } );
		}

		return route.fulfill( { contentType: 'text/html', body: page } );
	} );

	browser.on( 'dialog', ( box ) => {
		boxes.push( { type: box.type(), message: box.message() } );

		return box.dismiss();
	} );

	await browser.goto( SITE );

	return { sent, boxes };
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

/**
 * The question asked in the page.
 *
 * @param {import('@playwright/test').Page} browser The page.
 * @return {import('@playwright/test').Locator} The dialog.
 */
const question = ( browser ) =>
	browser.locator( 'dialog.sugarcommerce-dialog[open]' );

test( 'too few ticked: says why in a notice and sends nothing', async ( {
	page: browser,
} ) => {
	const { sent, boxes } = await open( browser );

	await tick( browser, [ 'Bass' ] );
	await browser.locator( 'select[name="action"]' ).selectOption( 'merge' );
	await browser.locator( '#doaction' ).click();

	await expect( browser.locator( '.sugarcommerce-bulk-notice' ) ).toHaveText(
		'Tick two or more collections to merge them.'
	);
	await expect( question( browser ) ).toHaveCount( 0 );
	await browser.waitForTimeout( 300 );
	expect( sent ).toEqual( [] );
	expect( boxes ).toEqual( [] );
	await expect( browser.locator( '#the-list' ) ).toBeVisible();
} );

test( 'asks with the count and the top row, and No sends nothing', async ( {
	page: browser,
} ) => {
	const { sent, boxes } = await open( browser );

	await tick( browser, [ 'Keys', 'Bass' ] );
	await browser.locator( 'select[name="action"]' ).selectOption( 'merge' );
	await browser.locator( '#doaction' ).click();

	await expect( question( browser ).locator( 'h2' ) ).toHaveText(
		'Merge the 2 ticked collections into “Bass”?'
	);
	await expect(
		question( browser ).locator( '.sugarcommerce-dialog__accept' )
	).toHaveText( 'Merge into the first ticked' );
	await question( browser )
		.locator( '.sugarcommerce-dialog__cancel' )
		.click();
	await expect( question( browser ) ).toHaveCount( 0 );

	// Escape is no as well.
	await browser.locator( '#doaction' ).click();
	await expect( question( browser ) ).toHaveCount( 1 );
	await browser.keyboard.press( 'Escape' );
	await expect( question( browser ) ).toHaveCount( 0 );

	await browser.waitForTimeout( 300 );
	expect( sent ).toEqual( [] );
	expect( boxes ).toEqual( [] );
} );

test( 'Yes, from the bottom Apply, sends the form', async ( {
	page: browser,
} ) => {
	const { sent, boxes } = await open( browser );

	await tick( browser, [ 'Drums' ] );
	await browser.locator( 'select[name="action2"]' ).selectOption( 'delete' );
	await browser.locator( '#doaction2' ).click();

	const accept = question( browser ).locator(
		'.sugarcommerce-dialog__accept'
	);

	await expect( question( browser ).locator( 'h2' ) ).toHaveText(
		'Are you sure?'
	);
	await expect( accept ).toHaveText( 'Delete' );
	await expect( accept ).toHaveClass( /is-destructive/ );

	// A delete: the focus starts on the answer that loses nothing.
	await expect(
		question( browser ).locator( '.sugarcommerce-dialog__cancel' )
	).toBeFocused();
	await accept.click();

	await expect.poll( () => sent.length ).toBe( 1 );
	expect( boxes ).toEqual( [] );
	expect( sent[ 0 ] ).toContain( 'action2=delete' );
	expect( sent[ 0 ] ).toContain( 'ids%5B%5D=11' );
} );

test( 'an action that asks nothing is sent at once', async ( {
	page: browser,
} ) => {
	const { sent, boxes } = await open( browser );

	await tick( browser, [ 'Keys' ] );
	await browser.locator( 'select[name="action"]' ).selectOption( 'archive' );
	await browser.keyboard.press( 'Tab' );
	await browser.locator( '#doaction' ).press( 'Enter' );

	await expect.poll( () => sent.length ).toBe( 1 );
	await expect( question( browser ) ).toHaveCount( 0 );
	expect( boxes ).toEqual( [] );
	expect( sent[ 0 ] ).toContain( 'action=archive' );
} );
