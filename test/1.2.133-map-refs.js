'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// A reference stored directly as a `Map` entry came back as the parser's internal
// DeferredRef placeholder (#30).  A reference to a container that is still open is
// deferred, because the container's own revive may hand back a different object than
// the accumulator; the second pass then writes the resolved value back where the
// placeholder landed.  Both halves of that looked only at properties -- but `map`'s
// `from` handler stores with set(), so a Map entry was neither noted nor found, and
// the placeholder stayed in the data.  The same blind spot attached an opening object
// to a Map as a property, leaving `map{k:{x:1}}` with a stray own `k` beside the entry.
describe( 'Added in 1.2.133 - references stored in a Map', function () {
	it( 'resolves a Map that holds itself', function () {
		const m = new Map();
		m.set( 'self', m );
		const back = JSOX.parse( JSOX.stringify( m ) );
		expect( back ).to.be.instanceOf( Map );
		expect( back.get( 'self' ) ).to.equal( back );
	} );
	it( 'resolves a Map entry pointing at the object around it', function () {
		const back = JSOX.parse( '{m:map{up:ref[]}}' );
		expect( back.m.get( 'up' ) ).to.equal( back );
	} );
	it( 'resolves a forward reference between two Map entries', function () {
		const back = JSOX.parse( 'map{a:ref["b"],b:{x:1}}' );
		expect( back.get( 'a' ) ).to.equal( back.get( 'b' ) );
		expect( back.get( 'b' ) ).to.deep.equal( { x:1 } );
	} );
	it( 'follows a reference path through a Map', function () {
		for( const text of [ '{m:map{k:{x:1}},r:ref["m","k"]}'
		                   , '{r:ref["m","k"],m:map{k:{x:1}}}' ] ) {
			const back = JSOX.parse( text );
			expect( back.r, text ).to.equal( back.m.get( 'k' ) );
		}
	} );
	it( 'round-trips a shared value held by two Map entries', function () {
		const shared = { x:1 };
		const m = new Map( [ [ 'a', shared ], [ 'b', shared ] ] );
		const back = JSOX.parse( JSOX.stringify( m ) );
		expect( back.get( 'a' ) ).to.equal( back.get( 'b' ) );
	} );
	it( 'stores a nested value as an entry only, not as a property too', function () {
		for( const text of [ 'map{k:{x:1}}', 'map{k:map{j:1}}', 'map{k:[1,2]}' ] ) {
			const m = JSOX.parse( text );
			expect( m.size, text ).to.equal( 1 );
			expect( Object.keys( m ), text ).to.deep.equal( [] );
			expect( JSOX.stringify( m ), text ).to.equal( text );
		}
	} );
} );
