'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// An object or array in key position with no `:value` after it.  The ':' is what takes
// the collected text as the field name, so reaching the close with a key still pending
// means it named nothing -- but the branch that reports a nameless field only runs when
// a value is waiting, and gathering a key never sets that.  So every one of these parsed
// and threw the key away: `{a:1,{b:2}}` came back as `{a:1}` with no complaint, which is
// a bad answer for what is most likely a missed field name (#29).
describe( 'Added in 1.2.133 - an object or array key with no value', function () {
	const nameless = /field name with no value/;

	it( 'rejects a lone object or array key', function () {
		expect( () => JSOX.parse( '{{a:1}}' ) ).to.throw( Error, nameless );
		expect( () => JSOX.parse( '{[1,2]}' ) ).to.throw( Error, nameless );
	} );
	it( 'rejects one that follows a good field', function () {
		// the case that loses data most quietly
		expect( () => JSOX.parse( '{a:1,{b:2}}' ) ).to.throw( Error, nameless );
	} );
	it( 'rejects one in a registered type that accepts such keys', function () {
		expect( () => JSOX.parse( 'map{{a:1}}' ) ).to.throw( Error, nameless );
		expect( () => JSOX.parse( 'map{{a:1}:1,{b:2}}' ) ).to.throw( Error, nameless );
	} );
	it( 'is the error a bare field name already gave', function () {
		expect( () => JSOX.parse( '{a}' ) ).to.throw( Error, nameless );
	} );
	it( 'leaves a key that does have a value alone', function () {
		expect( [ ...JSOX.parse( 'map{{a:1}:5}' ) ] ).to.deep.equal( [ [ { a:1 }, 5 ] ] );
		expect( [ ...JSOX.parse( 'map{[1,2]:x}' ) ] ).to.deep.equal( [ [ [ 1, 2 ], 'x' ] ] );
		expect( [ ...JSOX.parse( 'map{{a:1}:1,{b:2}:2}' ) ] )
			.to.deep.equal( [ [ { a:1 }, 1 ], [ { b:2 }, 2 ] ] );
	} );
	it( 'still says a plain object cannot hold such a key', function () {
		expect( () => JSOX.parse( '{{a:1}:2}' ) ).to.throw( Error, /needs a type that accepts one/ );
	} );
	it( 'leaves empty and ordinary bodies alone', function () {
		expect( JSOX.parse( '{}' ) ).to.deep.equal( {} );
		expect( JSOX.parse( '{a:1}' ) ).to.deep.equal( { a:1 } );
		expect( JSOX.parse( 'map{}' ) ).to.deep.equal( new Map() );
		expect( JSOX.parse( '[{a:1}]' ) ).to.deep.equal( [ { a:1 } ] );
	} );
} );
