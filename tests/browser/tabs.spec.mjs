/**
 * Tabs between lists in a real browser: the list on screen is the current
 * tab, the other is a link to its own list that the keyboard reaches and
 * Enter follows, what waits shows in core's bubble beside the label (and a
 * nought shows none), and on a phone both tabs stay on the screen. The tabs
 * are drawn by the package (lists.php), under core's own stylesheets.
 *
 * Run:
 *   npm run test:browser
 *
 * Environment:
 *   PHP_BINARY   The PHP that draws the tabs (default `php`).
 *   WP_CORE_DIR  The WordPress whose stylesheets are used.
 *   PW_CHANNEL   The browser channel (default `chrome`).
 */
import { test, expect } from '@playwright/test';
import { drawn, screen } from './lists.mjs';

const SITE = 'https://example.test/wp-admin/';

/**
 * Serve the Reviews list, and answer any other page with its address.
 *
 * @param {import('@playwright/test').Page} browser The page.
 */
async function open( browser ) {
	await browser.route( `${ SITE }**`, ( route ) => {
		const url = route.request().url();

		return route.fulfill( {
			contentType: 'text/html',
			body: url.endsWith( 'page=shop-reviews' )
				? screen( drawn.tabs + '<p>The reviews.</p>' )
				: `<!doctype html><title>${ url }</title>`,
		} );
	} );

	await browser.goto( `${ SITE }admin.php?page=shop-reviews` );
}

test( 'the list on screen is the current tab, with its bubble', async ( {
	page: browser,
} ) => {
	await open( browser );

	const nav = browser.getByRole( 'navigation', {
		name: 'Reviews and questions',
	} );
	const reviews = nav.getByRole( 'link', { name: /^Reviews/ } );
	const questions = nav.getByRole( 'link', { name: 'Questions' } );

	await expect( reviews ).toHaveAttribute( 'aria-current', 'page' );
	await expect( reviews ).toHaveClass( /nav-tab-active/ );
	await expect( questions ).not.toHaveAttribute( 'aria-current', /.*/ );

	const bubble = reviews.locator( '.wp-ui-notification' );

	await expect( bubble ).toHaveText( '3' );
	await expect( bubble ).toHaveAttribute( 'title', 'Waiting for you' );
	await expect( questions.locator( '.wp-ui-notification' ) ).toHaveCount( 0 );

	// The bubble sits inside the tab, beside its label.
	const tab = await reviews.boundingBox();
	const count = await bubble.boundingBox();

	expect( count.x ).toBeGreaterThan( tab.x );
	expect( count.x + count.width ).toBeLessThanOrEqual( tab.x + tab.width );
	expect( count.y ).toBeGreaterThanOrEqual( tab.y );
	expect( count.y + count.height ).toBeLessThanOrEqual( tab.y + tab.height );
} );

test( 'the keyboard reaches the other tab and Enter opens its list', async ( {
	page: browser,
} ) => {
	await open( browser );

	await browser.keyboard.press( 'Tab' );
	await expect(
		browser.getByRole( 'link', { name: /^Reviews/ } )
	).toBeFocused();

	await browser.keyboard.press( 'Tab' );
	await expect(
		browser.getByRole( 'link', { name: 'Questions' } )
	).toBeFocused();

	await browser.keyboard.press( 'Enter' );
	await expect( browser ).toHaveURL(
		`${ SITE }admin.php?page=shop-questions`
	);
} );

test( 'on a phone both tabs stay on the screen', async ( {
	page: browser,
} ) => {
	await browser.setViewportSize( { width: 390, height: 844 } );
	await open( browser );

	for ( const name of [ /^Reviews/, 'Questions' ] ) {
		const box = await browser.getByRole( 'link', { name } ).boundingBox();

		expect( box.x ).toBeGreaterThanOrEqual( 0 );
		expect( box.x + box.width ).toBeLessThanOrEqual( 390 );
	}

	expect(
		await browser.evaluate(
			() => document.documentElement.scrollWidth <= window.innerWidth
		)
	).toBe( true );
} );
