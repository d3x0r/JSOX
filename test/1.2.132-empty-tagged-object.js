'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// An object with a tag and no fields.  The container is built from the tag's
// `protoCon` when the object opens, so the type is already applied by the time it
// closes; what was left to do at the close was let the reviver finish with it,
// which a reviver answers to a call with no field name -- `map`'s does
// `return this`.  That call was made with `new` instead, which handed the reviver
// a fresh plain object as `this` and the accumulator as its `field` argument, so
// for a Map it was "this.set is not a function" and it logged two lines to the
// console on the way past.  `stringify` writes an empty Map as exactly `map{}`,
// so an empty Map could not survive a round trip.
describe( 'Added in 1.2.132 - a tagged object with no fields', function () {
	/** @param {string} text */
	function all( text ) {
		/** @type {unknown[]} */
		const got = [];
		const parser = JSOX.begin( v => got.push( v ) );
		parser.write( text + ' ' );
		return got;
	}

	it( 'parses an empty map', function () {
		const m = JSOX.parse( 'map{}' );
		expect( m ).to.be.instanceOf( Map );
		expect( m.size ).to.equal( 0 );
	} );
	it( 'round-trips an empty map', function () {
		expect( JSOX.stringify( new Map() ) ).to.equal( 'map{}' );
		expect( JSOX.parse( JSOX.stringify( new Map() ) ) ).to.deep.equal( new Map() );
	} );
	it( 'leaves a map with fields alone', function () {
		expect( [ ...JSOX.parse( 'map{a:1}' ) ] ).to.deep.equal( [ [ 'a', 1 ] ] );
		expect( [ ...JSOX.parse( 'map{{a:1}:2}' ) ] ).to.deep.equal( [ [ { a:1 }, 2 ] ] );
	} );
	it( 'leaves an untagged empty object alone', function () {
		expect( JSOX.parse( '{}' ) ).to.deep.equal( {} );
		expect( JSOX.parse( '[]' ) ).to.deep.equal( [] );
	} );
	it( 'gives an object for an empty body under an unregistered tag', function () {
		// An unknown tag opens as a class definition and only something later in the
		// body says otherwise.  A definition with no fields names nothing and could
		// never be instantiated, so an empty body is not one: it is a tagged object
		// with no fields.  This used to deliver no value at all.
		expect( all( 'thing{}' ) ).to.deep.equal( [ {} ] );
	} );
	it( 'stops swallowing what follows it', function () {
		// the close produced no value, so the one it should have produced stayed
		// pending and the next value in the stream overwrote it
		expect( all( 'foo{} foo{a:1}' ) ).to.deep.equal( [ {}, { a:1 } ] );
		expect( all( 'foo{a:1} foo{}' ) ).to.deep.equal( [ { a:1 }, {} ] );
		expect( all( 'foo{} 8' ) ).to.deep.equal( [ {}, 8 ] );
		expect( all( 'map{} map{}' ) ).to.deep.equal( [ new Map(), new Map() ] );
	} );
	it( 'leaves a definition with fields a definition', function () {
		// `p{a,b}` declares a shape and is not itself a value
		expect( all( 'p{a,b}' ) ).to.deep.equal( [] );
		expect( all( 'p{a,b}p{1,2}' ) ).to.deep.equal( [ { a:1, b:2 } ] );
	} );
	it( 'says nothing on the console', function () {
		const log = console.log;
		/** @type {unknown[]} */
		const said = [];
		console.log = ( ...args ) => said.push( args );
		try { JSOX.parse( 'map{}' ); } finally { console.log = log; }
		expect( said ).to.deep.equal( [] );
	} );
} );
