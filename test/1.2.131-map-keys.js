'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// A Map is written as `map{field:value}`, so its keys are field names, and a field
// name is text.  A key with no text form has nothing to write: an object key used to
// reach the field-name code and fail inside it with `s.includes is not a function`,
// and an array key was spelled out as its elements, so [1,2] and [12] both became the
// key "12" and one of the two entries was lost.  Both say what is wrong now.  A key
// that does have a text form is written as that text, and so comes back as a string.
describe( 'Added in 1.2.131 - a Map key is a field name', function () {
	describe( 'Keys that are written', function () {
		it( 'writes a string key as itself', function () {
			expect( JSOX.stringify( new Map( [ [ 'a', 1 ] ] ) ) ).to.equal( 'map{a:1}' );
		} );
		it( 'writes a number, boolean or bigint key as its text', function () {
			expect( JSOX.stringify( new Map( [ [ 1, 'x' ] ] ) ) ).to.equal( "map{'1':x}" );
			expect( JSOX.stringify( new Map( [ [ true, 'x' ] ] ) ) ).to.equal( 'map{"true":x}' );
			expect( JSOX.stringify( new Map( [ [ 5n, 'x' ] ] ) ) ).to.equal( 'map{"5":x}' );
			expect( JSOX.stringify( new Map( [ [ NaN, 'x' ] ] ) ) ).to.equal( 'map{"NaN":x}' );
		} );
		it( 'returns such a key as the string that was written', function () {
			// the documented loss: a field name is text, so this is what it can be
			const m = JSOX.parse( JSOX.stringify( new Map( [ [ 1, 'x' ] ] ) ) );
			expect( m ).to.be.an.instanceof( Map );
			expect( [ ...m.keys() ] ).to.deep.equal( [ '1' ] );
			expect( m.get( '1' ) ).to.equal( 'x' );
		} );
		it( 'round-trips a string key unchanged', function () {
			const m = JSOX.parse( JSOX.stringify( new Map( [ [ 'a', 1 ], [ 'b', 2 ] ] ) ) );
			expect( [ ...m ] ).to.deep.equal( [ [ 'a', 1 ], [ 'b', 2 ] ] );
		} );
	} );

	describe( 'Keys that have no field name', function () {
		it( 'rejects an object key instead of failing inside getIdentifier', function () {
			expect( () => JSOX.stringify( new Map( [ [ { id:1 }, 'x' ] ] ) ) )
				.to.throw( TypeError, /Map key must be a string/ );
			expect( () => JSOX.stringify( new Map( [ [ { id:1 }, 'x' ] ] ) ) )
				.to.throw( /an object key has no field name/ );
		} );
		it( 'rejects an array key rather than losing an entry to a collision', function () {
			// these two keys used to collide on "12", and the first entry was lost
			expect( () => JSOX.stringify( new Map( [ [ [ 1, 2 ], 'x' ], [ [ 12 ], 'y' ] ] ) ) )
				.to.throw( /an array key has no field name/ );
		} );
		it( 'rejects a null key', function () {
			expect( () => JSOX.stringify( new Map( [ [ null, 'x' ] ] ) ) )
				.to.throw( /null key has no field name/ );
		} );
		it( 'rejects an undefined key', function () {
			expect( () => JSOX.stringify( new Map( [ [ undefined, 'x' ] ] ) ) )
				.to.throw( /undefined key has no field name/ );
		} );
		it( 'names the offending key only, leaving good keys alone', function () {
			const ok = new Map( [ [ 'a', 1 ] ] );
			expect( JSOX.stringify( ok ) ).to.equal( 'map{a:1}' );
			expect( () => JSOX.stringify( new Map( [ [ 'a', 1 ], [ [ 2 ], 'y' ] ] ) ) )
				.to.throw( /an array key/ );
		} );
	} );
} );
