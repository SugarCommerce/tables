/**
 * An item as a row's title has its actions under its name, not under its
 * picture.
 *
 * A list of downloads draws each file as an item -- the product's picture
 * and the file's name -- in its first column, and the row's actions went
 * under the picture at the cell's edge, where a person's cell starts them
 * under the name. The picture is pinned in the cell's padding as a
 * person's is, so the name, the line under it and the actions start at one
 * edge, at either size, wide or on a phone.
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
		join( pkg, 'tests/browser/item-row.php' ),
	] ).toString()
);

const page = `<!doctype html><html><head><meta charset="utf-8">
	<meta name="viewport" content="width=device-width,initial-scale=1">
	${ [ ...core, ours ].map( ( css ) => `<style>${ css }</style>` ).join( '' ) }
	</head><body class="wp-admin wp-core-ui js">
	<div id="wpwrap"><div id="wpcontent"><div id="wpbody"><div id="wpbody-content"><div class="wrap">
	<table class="wp-list-table widefat fixed striped table-view-list">
	<thead><tr><th class="manage-column column-file column-primary">File</th>
	<th class="manage-column column-order">Order</th></tr></thead>
	<tbody id="the-list">${ [ 'small', 'large' ]
		.map(
			( size ) => `<tr id="${ size }">
			<td class="file column-file has-row-actions column-primary" data-colname="File">${ drawn[ size ] }<button type="button" class="toggle-row"></button></td>
			<td class="order column-order" data-colname="Order">#521817</td></tr>`
		)
		.join( '' ) }</tbody></table>
	</div></div></div></div></div></body></html>`;

/**
 * Where a row's picture, name and actions start, and its cell.
 *
 * @param {import('@playwright/test').Page} browser The page the table is on.
 * @param {string}                          row     The row's id.
 * @return {Promise<Object>} The measurements.
 */
function measure( browser, row ) {
	return browser
		.locator( `#${ row } .column-primary` )
		.evaluate( ( cell ) => {
			const at = ( el ) => el.getBoundingClientRect();
			const picture = at( cell.querySelector( 'img' ) );
			const title = at(
				cell.querySelector( '.sugarcommerce-item-title' )
			);
			const actions = at( cell.querySelector( '.row-actions span' ) );
			const box = at( cell );

			return {
				picture: picture.left - box.left,
				pictureRight: picture.right - box.left,
				pictureTop: picture.top - box.top,
				title: title.left - box.left,
				actions: actions.left - box.left,
				actionsTop: actions.top - box.top,
				titleBottom: title.bottom - box.top,
			};
		} );
}

for ( const width of [ 1440, 390 ] ) {
	test( `an item's actions start under its name at ${ width }px`, async ( {
		page: browser,
	} ) => {
		await browser.setViewportSize( { width, height: 900 } );
		await browser.setContent( page );
		await browser.waitForLoadState( 'load' );

		for ( const row of [ 'small', 'large' ] ) {
			const at = await measure( browser, row );

			// The picture in the cell's padding, the name and the actions
			// beside it at one edge, and the actions under the name.
			expect( at.picture, row ).toBeCloseTo( 10, 0 );
			expect( at.title, row ).toBeGreaterThanOrEqual( at.pictureRight );
			expect( at.actions, row ).toBeCloseTo( at.title, 0 );
			expect( at.actionsTop, row ).toBeGreaterThanOrEqual(
				at.titleBottom - 1
			);
			expect( at.pictureTop, row ).toBeCloseTo( 9, 0 );
		}
	} );
}
