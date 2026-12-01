'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// The conversions that turn a tag back into its type were registered only by
// JSOX.stringifier(), which parse() never calls, so a process that only parsed got
// none of them.  JSOX.parse(JSOX.stringify(m)) looked right only because the
// stringify had run first and left them behind.
describe( 'Added in 1.2.131 - a tag is restored without a stringify first', function () {
	it( 'parses a map into a Map', function () {
		const m = JSOX.parse( 'map{a:1}' );
		expect( m ).to.be.an.instanceof( Map );
		expect( [ ...m ] ).to.deep.equal( [ [ 'a', 1 ] ] );
	} );
	it( 'parses a regex into a RegExp', function () {
		const r = JSOX.parse( "regex'/ab/i'" );
		expect( r ).to.be.an.instanceof( RegExp );
		expect( r.source ).to.equal( 'ab' );
		expect( r.flags ).to.equal( 'i' );
	} );
	it( 'still does after JSOX.reset(), which clears the registrations', function () {
		JSOX.reset();
		expect( JSOX.parse( 'map{a:1}' ) ).to.be.an.instanceof( Map );
	} );
	it( 'round-trips a Map either way round', function () {
		const m = new Map( [ [ 'a', 1 ], [ 'b', 2 ] ] );
		expect( [ ...JSOX.parse( JSOX.stringify( m ) ) ] ).to.deep.equal( [ ...m ] );
	} );
} );

// A key that starts with '-' and continues with digits is lexed as a number, so its
// sign was held in a flag rather than collected as text, and nothing claimed it when
// the token became a field name: the key lost its sign and the value that followed
// gained one.
describe( 'Added in 1.2.131 - a negative key keeps its sign', function () {
	it( 'keeps the sign on a key inside a container', function () {
		expect( JSOX.parse( '[{-1:5}]' ) ).to.deep.equal( [ { '-1':5 } ] );
	} );
	it( 'does not move the sign onto the value', function () {
		// this used to give { '1': -5 }
		const got = JSOX.parse( '[{-1:5}]' )[0];
		expect( Object.keys( got ) ).to.deep.equal( [ '-1' ] );
		expect( got['-1'] ).to.equal( 5 );
	} );
	it( 'keeps the sign on a key that is not the first', function () {
		expect( JSOX.parse( '{a:1,-1:2}' ) ).to.deep.equal( { a:1, '-1':2 } );
	} );
	it( 'keeps the sign on a map key', function () {
		const m = JSOX.parse( 'map{-1:2,-2:3}' );
		expect( [ ...m ] ).to.deep.equal( [ [ '-1', 2 ], [ '-2', 3 ] ] );
	} );
	it( 'leaves a signed value alongside a signed key alone', function () {
		expect( JSOX.parse( '[{-1:5,b:-6}]' ) ).to.deep.equal( [ { '-1':5, b:-6 } ] );
		expect( JSOX.parse( '{-1:-2}' ) ).to.deep.equal( { '-1':-2 } );
	} );
	it( 'agrees with the first key in an object, which always worked', function () {
		expect( JSOX.parse( '{-1:2}' ) ).to.deep.equal( { '-1':2 } );
		expect( JSOX.parse( '{-1.5:2}' ) ).to.deep.equal( { '-1.5':2 } );
	} );
	it( 'still rejects a signed partial keyword as a key', function () {
		expect( () => JSOX.parse( '[{-Infinit:1}]' ) ).to.throw();
	} );
} );
