/**
 * What the list behaviours' specs share: the markup lists.php draws, a
 * screen to put it on, and the built scripts with WordPress's own
 * modules played by small fakes that keep what they were asked.
 *
 * Imported by bulk-confirm.spec.mjs, reorder.spec.mjs and tabs.spec.mjs;
 * not run on its own. Reads `PHP_BINARY` (default `php`).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { core, ours, pkg } from './support.mjs';

export const drawn = JSON.parse(
	execFileSync( process.env.PHP_BINARY ?? 'php', [
		join( pkg, 'tests/browser/lists.php' ),
	] ).toString()
);

const reorderCss = readFileSync(
	join( pkg, 'assets/css/reorder.css' ),
	'utf8'
);

// The look of a question asked in the page: sugarcommerce/fields' dialog,
// from the sibling clone, as Fields\Dialog::style() enqueues it.
const dialogCss = readFileSync(
	join( pkg, '../fields/assets/css/dialog.css' ),
	'utf8'
);

/**
 * WordPress's dom-ready, api-fetch and a11y, kept to what the scripts use.
 * api-fetch answers at once, or refuses while `window.failSaves` is true;
 * what it is sent goes in `window.posted`, what is said in `window.spoken`.
 */
const fakes = `window.posted = []; window.spoken = []; window.failSaves = false;
window.wp = {
	domReady: ( fn ) => 'loading' === document.readyState
		? document.addEventListener( 'DOMContentLoaded', fn ) : fn(),
	apiFetch: ( options ) => {
		window.posted.push( options );
		return window.failSaves ? Promise.reject( new Error( 'no' ) ) : Promise.resolve( {} );
	},
	a11y: { speak: ( message ) => window.spoken.push( message ) },
};`;

/**
 * A built script, printed as WordPress prints one: its settings before it,
 * then the script under the id its handle gives.
 *
 * @param {string} entry  The build's entry: `reorder`, `bulk-confirm`.
 * @param {Object} script What lists.php drew for it: `handle`, `inline`.
 * @return {string} The two <script> elements.
 */
export function built( entry, script ) {
	return `<script>${ script.inline }</script>
	<script id="${ script.handle }-js">${ readFileSync(
		join( pkg, `assets/build/${ entry }.js` ),
		'utf8'
	) }</script>`;
}

/**
 * An admin screen of this build's, with WordPress's stylesheets and the
 * package's, holding the given markup and then the scripts.
 *
 * @param {string} body    The screen's content, inside its `.wrap`.
 * @param {string} scripts The scripts, after it.
 * @return {string} The page.
 */
export function screen( body, scripts = '' ) {
	return `<!doctype html><html><head><meta charset="utf-8">
	<meta name="viewport" content="width=device-width,initial-scale=1">
	${ [ ...core, ours, reorderCss, dialogCss ]
		.map( ( css ) => `<style>${ css }</style>` )
		.join( '' ) }
	<script>${ fakes }</script>
	</head><body class="wp-admin wp-core-ui js">
	<div id="wpwrap"><div id="wpcontent"><div id="wpbody"><div id="wpbody-content">
	<div class="wrap" ${ drawn.marker }>
	<h1 class="wp-heading-inline">Collections</h1><hr class="wp-header-end">
	${ body }
	</div></div></div></div></div>${ scripts }</body></html>`;
}

/**
 * A list's rows: a tick box, a title and, when given, a cell each.
 *
 * @param {string[]} names The rows' titles, top first.
 * @param {string[]} cells A second cell for each row.
 * @return {string} The rows.
 */
export function rows( names, cells = [] ) {
	return names
		.map(
			( name, index ) => `<tr id="row-${ index + 11 }">
		<th scope="row" class="check-column"><input type="checkbox" name="ids[]" value="${
			index + 11
		}" aria-label="Select ${ name }"></th>
		<td class="name column-name has-row-actions column-primary"><strong><a class="row-title" href="#${ name }">${ name }</a></strong></td>
		${ cells[ index ] ? `<td class="sort_order column-sort_order">${ cells[ index ] }</td>` : '' }
		</tr>`
		)
		.join( '' );
}
