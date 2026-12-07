/**
 * An item's picture is a person's avatar's size, corner and line.
 *
 * A list of subscriptions has a customer and a product side by side in each
 * row. The product's thumbnail was once 24px against the customer's 32px
 * avatar, so the two pictures in one row were different sizes. The cells
 * are drawn by the package itself (pictures.php) and shown under
 * WordPress's own stylesheets and this package's.
 *
 * The same row holds an item's name to two lines, and, opened up on a
 * phone, the customer's avatar clear of the "Customer" beside it.
 *
 * Run:
 *   npm run test:browser
 *
 * Environment:
 *   PHP_BINARY   The PHP that draws the cells (default `php`).
 *   WP_CORE_DIR  The WordPress whose stylesheets are used (default: the
 *                one this package sits in).
 *   PW_CHANNEL   The browser channel (default `chrome`).
 */
import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { core, ours, pkg } from './support.mjs';

const drawn = JSON.parse(
	execFileSync( process.env.PHP_BINARY ?? 'php', [
		join( pkg, 'tests/browser/pictures.php' ),
	] ).toString()
);

const page = `<!doctype html><html><head><meta charset="utf-8">
	<meta name="viewport" content="width=device-width,initial-scale=1">
	${ [ ...core, ours ].map( ( css ) => `<style>${ css }</style>` ).join( '' ) }
	</head><body class="wp-admin wp-core-ui js">
	<div id="wpwrap"><div id="wpcontent"><div id="wpbody"><div id="wpbody-content"><div class="wrap">
	<table class="wp-list-table widefat fixed striped table-view-list">
	<thead><tr><th class="manage-column column-name column-primary">Name</th>
	<th class="manage-column column-customer">Customer</th>
	<th class="manage-column column-product">Product</th>
	<th class="manage-column column-image">Image</th>
	<th class="manage-column column-long">Long</th></tr></thead>
	<tbody id="the-list"><tr class="is-expanded">
	<td class="name column-name has-row-actions column-primary" data-colname="Name"><strong>#11</strong></td>
	<td class="customer column-customer" data-colname="Customer">${ drawn.person }</td>
	<td class="product column-product" data-colname="Product">${ drawn.tile }</td>
	<td class="image column-image" data-colname="Image">${ drawn.image }</td>
	<td class="long column-long" data-colname="Long">${ drawn.long }</td>
	</tr></tbody></table>
	</div></div></div></div></div></body></html>`;

/**
 * A picture's size, corner and how far down its cell it starts.
 *
 * @param {import('@playwright/test').Page} browser  The page the table is on.
 * @param {string}                          selector The picture.
 * @return {Promise<Object>} The measurements.
 */
function measure( browser, selector ) {
	return browser.locator( selector ).evaluate( ( el ) => {
		const box = el.getBoundingClientRect();
		const cell = el.closest( 'td' ).getBoundingClientRect();
		const style = window.getComputedStyle( el );

		return {
			width: box.width,
			height: box.height,
			radius:
				parseFloat( style.borderTopLeftRadius ) *
				( style.borderTopLeftRadius.endsWith( '%' )
					? box.width / 100
					: 1 ),
			top: box.top - cell.top,
		};
	} );
}

for ( const width of [ 1440, 390 ] ) {
	test( `an item's picture is a person's avatar's size at ${ width }px`, async ( {
		page: browser,
	} ) => {
		await browser.setViewportSize( { width, height: 900 } );
		await browser.setContent( page );
		await browser.waitForLoadState( 'load' );

		const avatar = await measure( browser, '.column-customer img.avatar' );
		const tile = await measure(
			browser,
			'.column-product .sugarcommerce-item > img'
		);
		const image = await measure(
			browser,
			'.column-image .sugarcommerce-item > img'
		);

		expect( avatar.width ).toBe( 32 );
		expect( avatar.height ).toBe( 32 );

		for ( const picture of [ tile, image ] ) {
			expect( picture.width ).toBe( avatar.width );
			expect( picture.height ).toBe( avatar.height );
			expect( picture.radius ).toBeCloseTo( avatar.radius, 2 );
			expect( picture.top ).toBeCloseTo( avatar.top, 2 );
		}
	} );

	test( `an item's name runs to two lines and no more at ${ width }px`, async ( {
		page: browser,
	} ) => {
		await browser.setViewportSize( { width, height: 900 } );
		await browser.setContent( page );

		const at = await browser
			.locator( 'td.column-long' )
			.evaluate( ( cell ) => {
				const lines = ( el ) =>
					Math.round(
						el.getBoundingClientRect().height /
							parseFloat(
								window.getComputedStyle( el ).lineHeight
							)
					);
				const title = cell.querySelector( '.sugarcommerce-item-title' );
				const meta = cell.querySelector( '.sugarcommerce-item-meta' );

				return {
					title: lines( title ),
					cut: title.scrollHeight > title.clientHeight,
					meta: lines( meta ),
				};
			} );

		expect( at.title ).toBe( 2 );
		expect( at.cut ).toBe( true );
		expect( at.meta ).toBe( 1 );
	} );
}

// A row opened up on a phone shows each cell's column name in its left
// third. The avatar was pinned at the cell's own edge, over "Customer".
test( "a person's avatar clears its column's name on a phone", async ( {
	page: browser,
} ) => {
	await browser.setViewportSize( { width: 390, height: 900 } );
	await browser.setContent( page );
	await browser.waitForLoadState( 'load' );

	const at = await browser
		.locator( 'td.column-customer' )
		.evaluate( ( cell ) => {
			const box = cell.getBoundingClientRect();
			const label = window.getComputedStyle( cell, '::before' );
			const avatar = cell
				.querySelector( 'img.avatar' )
				.getBoundingClientRect();
			const name = cell
				.querySelector( '.sugarcommerce-person-name' )
				.getBoundingClientRect();

			return {
				label:
					box.left +
					parseFloat( label.left ) +
					parseFloat( label.width ),
				avatar: avatar.left,
				gap: name.left - avatar.right,
				start: avatar.left - box.left,
				value: box.width * 0.35,
			};
		} );

	expect( at.avatar ).toBeGreaterThanOrEqual( at.label );
	expect( at.start ).toBeCloseTo( at.value, 0 );
	expect( at.gap ).toBeGreaterThanOrEqual( 8 );
} );
