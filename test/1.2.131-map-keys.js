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

	describe( 'Keys with no field name are written as values', function () {
		it( 'writes an object key as the object', function () {
			expect( JSOX.stringify( new Map( [ [ { id:1 }, 'x' ] ] ) ) ).to.equal( 'map{{id:1}:x}' );
		} );
		it( 'reads an object key back as an object', function () {
			// it used to fail inside getIdentifier with `s.includes is not a function`
			const m = JSOX.parse( JSOX.stringify( new Map( [ [ { id:1 }, 'x' ] ] ) ) );
			expect( m ).to.be.an.instanceof( Map );
			expect( [ ...m ] ).to.deep.equal( [ [ { id:1 }, 'x' ] ] );
		} );
		it( 'keeps two array keys apart', function () {
			// [1,2] and [12] were both spelled out as "12", so they collided on one key
			// and the first entry was lost
			const m = new Map( [ [ [ 1, 2 ], 'x' ], [ [ 12 ], 'y' ] ] );
			expect( JSOX.stringify( m ) ).to.equal( 'map{[1,2]:x,[12]:y}' );
			expect( [ ...JSOX.parse( JSOX.stringify( m ) ) ] ).to.deep.equal( [ ...m ] );
		} );
		it( 'round-trips a nested key', function () {
			const m = new Map( [ [ { a:{ b:[ 1, 2 ] } }, 'x' ] ] );
			expect( [ ...JSOX.parse( JSOX.stringify( m ) ) ] ).to.deep.equal( [ ...m ] );
		} );
		it( 'round-trips a key and a value that are both objects', function () {
			const m = new Map( [ [ { id:1 }, { v:2 } ] ] );
			expect( [ ...JSOX.parse( JSOX.stringify( m ) ) ] ).to.deep.equal( [ ...m ] );
		} );
		it( 'mixes plain and complex keys in one map', function () {
			const m = new Map( [ [ 'a', 1 ], [ { b:2 }, 3 ], [ [ 4 ], 5 ] ] );
			expect( JSOX.stringify( m ) ).to.equal( 'map{a:1,{b:2}:3,[4]:5}' );
			expect( [ ...JSOX.parse( JSOX.stringify( m ) ) ] ).to.deep.equal( [ ...m ] );
		} );
		it( 'leaves a string key that contains a bracket a string', function () {
			const m = new Map( [ [ '}', 1 ] ] );
			expect( JSOX.stringify( m ) ).to.equal( 'map{"}":1}' );
			expect( [ ...JSOX.parse( JSOX.stringify( m ) ) ] ).to.deep.equal( [ ...m ] );
		} );
		it( 'still rejects a key with no encoding that reads back', function () {
			// `map{null:1}` is already a keyword key, which is the string 'null', so a
			// null key has no form that can be told apart from it
			expect( () => JSOX.stringify( new Map( [ [ null, 'x' ] ] ) ) )
				.to.throw( TypeError, /null key has nothing to write/ );
			expect( () => JSOX.stringify( new Map( [ [ undefined, 'x' ] ] ) ) )
				.to.throw( /undefined key has nothing to write/ );
			expect( () => JSOX.stringify( new Map( [ [ Symbol( 's' ), 'x' ] ] ) ) )
				.to.throw( /symbol key has nothing to write/ );
		} );
	} );

	describe( 'Reading such a key', function () {
		it( 'takes the bracket as the quote, so a bracket in a string is text', function () {
			const m = JSOX.parse( 'map{{a:"}"}:1}' );
			expect( [ ...m ] ).to.deep.equal( [ [ { a:'}' }, 1 ] ] );
		} );
		it( 'steps over a comment that holds a bracket', function () {
			expect( [ ...JSOX.parse( 'map{/*}*/{a:1}:2}' ) ] ).to.deep.equal( [ [ { a:1 }, 2 ] ] );
			expect( [ ...JSOX.parse( 'map{{a:1 /*}*/}:2}' ) ] ).to.deep.equal( [ [ { a:1 }, 2 ] ] );
			expect( [ ...JSOX.parse( 'map{{a:1 //}' + String.fromCharCode( 10 ) + '}:2}' ) ] ).to.deep.equal( [ [ { a:1 }, 2 ] ] );
		} );
		it( 'requires the closer to match its opener', function () {
			expect( () => JSOX.parse( 'map{{a:1]:2}' ) ).to.throw( /mismatched bracket/ );
			// malformed input that a bracket count alone used to accept
			expect( () => JSOX.parse( '{ [ my-key:3 } }' ) ).to.throw( /mismatched bracket/ );
		} );
		it( 'needs a type that can hold such a key', function () {
			// a plain object cannot; `{{a:1}:2}` used to come out as `{'':2}`
			expect( () => JSOX.parse( '{{a:1}:2}' ) ).to.throw( /needs a type that accepts one/ );
			expect( () => JSOX.parse( '{[1,2]:1}' ) ).to.throw( /needs a type that accepts one/ );
		} );
		it( 'accepts one anywhere in the body, not only first', function () {
			expect( [ ...JSOX.parse( 'map{a:1,{b:2}:3}' ) ] ).to.deep.equal( [ [ 'a', 1 ], [ { b:2 }, 3 ] ] );
		} );
	} );
} );
