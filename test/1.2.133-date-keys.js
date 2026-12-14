'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// A `Date` used as a `Map` key.  `stringify` writes it as a bare date, and the parser
// could not read that back: a ':' joined the number as soon as a '-' had been seen, so
// the ':' that ends the key was swallowed and the value after it was reported as
// unexpected.  ISO 8601 puts at most two colons in a time and one in a zone offset, and
// a 'Z' closes the literal, so the parser now knows where the date ends (#28).
describe( 'Added in 1.2.133 - a date in key position', function () {
	it( 'reads back every form stringify can write', function () {
		for( const text of [ 'map{2026-01-02:x}'
		                   , 'map{2026-01-02T03:04:05:x}'
		                   , 'map{2026-01-02T03:04:05.000Z:x}'
		                   , 'map{2026-01-01T19:04:05.000-08:00:x}' ] ) {
			const m = JSOX.parse( text );
			expect( m, text ).to.be.instanceOf( Map );
			expect( m.size, text ).to.equal( 1 );
			expect( [ ...m.values() ], text ).to.deep.equal( [ 'x' ] );
		}
	} );
	it( 'round-trips a Map with a Date key', function () {
		const when = new Date( Date.UTC( 2026, 0, 2, 3, 4, 5 ) );
		const text = JSOX.stringify( new Map( [ [ when, 'x' ] ] ) );
		const back = JSOX.parse( text );
		expect( back.size ).to.equal( 1 );
		expect( back.get( [ ...back.keys() ][0] ) ).to.equal( 'x' );
	} );
	it( 'gives the key as its text, as every other scalar key does', function () {
		// `1` comes back as '1' and `true` as 'true'; a date is the same
		const key = [ ...JSOX.parse( 'map{2026-01-02:x}' ).keys() ][0];
		expect( key ).to.equal( '2026-01-02' );
	} );
	it( 'leaves a date used as a value alone', function () {
		expect( JSOX.parse( '2026-01-02' ) ).to.be.instanceOf( Date );
		expect( JSOX.parse( '2026-01-02T03:04:05.000Z' ).toISOString() )
			.to.equal( '2026-01-02T03:04:05.000Z' );
		// the zone offset carries a colon of its own, after the time's two
		expect( JSOX.parse( '2026-01-01T19:04:05.000-08:00' ).toISOString() )
			.to.equal( '2026-01-02T03:04:05.000Z' );
		expect( JSOX.parse( '{a:2026-01-02T03:04:05.000Z}' ).a.toISOString() )
			.to.equal( '2026-01-02T03:04:05.000Z' );
		expect( JSOX.parse( '[2026-01-02,2026-01-03]' ).map( d => d.toISOString() ) )
			.to.deep.equal( [ '2026-01-02T00:00:00.000Z', '2026-01-03T00:00:00.000Z' ] );
	} );
	it( 'still takes a date as a plain object key', function () {
		expect( JSOX.parse( '{2026-01-02:1}' ) ).to.deep.equal( { '2026-01-02': 1 } );
	} );
} );

// A ':' at the top level had nothing to follow and nothing to report it: a completed
// number there finishes the document's value, so the ':' was handed back to a reader that
// had already stopped and the rest of the text vanished.  Whoever writes `03:04:05` means
// a time, and RFC 3339 has no time-only form -- so the date part is required, and the
// hour is a bad thing to hand back in its place.
describe( 'Added in 1.2.133 - a stray colon at the top level', function () {
	it( 'faults instead of returning the leading number', function () {
		expect( () => JSOX.parse( '12:30' ) ).to.throw( /has no field name/ );
		expect( () => JSOX.parse( '03:04:05' ) ).to.throw( /has no field name/ );
	} );
	it( 'leaves a numeric key alone, which is where a colon does belong', function () {
		expect( JSOX.parse( '{12:30}' ) ).to.deep.equal( { '12': 30 } );
		expect( JSOX.parse( '{03:04}' ) ).to.deep.equal( { '03': 4 } );
		expect( [ ...JSOX.parse( 'map{1:x}' ).entries() ] ).to.deep.equal( [ [ '1', 'x' ] ] );
	} );
	it( 'leaves class redefinition alone, which is a colon at this level', function () {
		expect( JSOX.parse( 'p{a,b}p:{c,d}p{3,4}' ) ).to.deep.equal( { c: 3, d: 4 } );
	} );
} );
