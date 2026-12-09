/**
 * The question a row action's link asks before it goes (Support\Confirm):
 * its `data-sugarcommerce-confirm`, yes in the link's own words, red for
 * an action that takes something away, and -- for a link whose action the
 * server asks again without the answer -- `confirmed=1` added on yes.
 */

/**
 * What a link asks.
 *
 * @param {Element} link  The row action's link.
 * @param {Object}  words The copy's words: `cancel`.
 * @return {Object|null} What to ask (the dialog's ask(), with onAccept), or null for a link that asks nothing.
 */
export function questionFor( link, words = {} ) {
	const title = link.getAttribute( 'data-sugarcommerce-confirm' );

	if ( ! title ) {
		return null;
	}

	const answer = link.getAttribute( 'data-sugarcommerce-confirm-answer' );

	return {
		title,
		accept: link.textContent.trim() || undefined,
		cancel: words.cancel || undefined,
		danger:
			'1' === link.getAttribute( 'data-sugarcommerce-confirm-danger' ),
		onAccept: answer
			? ( element ) => {
					element.setAttribute(
						'href',
						withAnswer(
							element.getAttribute( 'href' ) || '',
							answer
						)
					);
				}
			: undefined,
	};
}

/**
 * An address with the answer added: `{name}=1`, once.
 *
 * @param {string} href The address.
 * @param {string} name The answer's query argument.
 * @return {string} The address that answers.
 */
export function withAnswer( href, name ) {
	if ( new RegExp( '[?&]' + name + '=1(&|#|$)' ).test( href ) ) {
		return href;
	}

	const [ before, hash ] = href.split( '#' );
	const joined =
		before + ( before.includes( '?' ) ? '&' : '?' ) + name + '=1';

	return undefined === hash ? joined : joined + '#' + hash;
}
