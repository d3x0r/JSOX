'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// A digit string is a number; an `n` suffix is the only thing that asks for a BigInt,
// as it is in the C parser.  A number used to be promoted by counting the characters in
// the token: every integer of 14 or more of them was promoted, so 10000000000000 came
// back as a BigInt although a double holds it exactly, and the 13-character arm read the
// value container instead of its text and so never fired at all.  The sign is held
// separately from the collected digits, and the BigInt path ignored it, so `-5n` parsed
// as 5n.
describe( 'Added in 1.2.131 - only an n suffix makes a BigInt, and it keeps its sign', function () {
	describe( 'What stays a number', function () {
		it( 'keeps an integer a double holds exactly', function () {
			expect( JSOX.parse( '10000000000000' ) ).to.equal( 10000000000000 );
			expect( JSOX.parse( '9999999999999' ) ).to.equal( 9999999999999 );
			expect( JSOX.parse( '{"id":10000000000000}' ) ).to.deep.equal( { id:10000000000000 } );
		} );
		it( 'keeps the largest safe integer, either sign', function () {
			expect( JSOX.parse( '9007199254740991' ) ).to.equal( 9007199254740991 );
			expect( JSOX.parse( '-9007199254740991' ) ).to.equal( -9007199254740991 );
		} );
		it( 'does not promote an exponent or a decimal, however large', function () {
			expect( JSOX.parse( '1e20' ) ).to.equal( 1e20 );
			expect( JSOX.parse( '-1e20' ) ).to.equal( -1e20 );
			expect( JSOX.parse( '1.5' ) ).to.equal( 1.5 );
			expect( JSOX.parse( '-1.5' ) ).to.equal( -1.5 );
		} );
		it( 'ignores digit separators in deciding', function () {
			// the same value as 10000000000000, written with separators
			expect( JSOX.parse( '1_000_000_000_0000' ) ).to.equal( 10000000000000 );
		} );
		it( 'keeps a small number in every radix', function () {
			expect( JSOX.parse( '0x1f9d' ) ).to.equal( 0x1f9d );
			expect( JSOX.parse( '0b1010' ) ).to.equal( 10 );
			expect( JSOX.parse( '0o777' ) ).to.equal( 511 );
		} );
	} );

	describe( 'What a large integer does without the suffix', function () {
		it( 'stays a number past 2^53, as JSON.parse does', function () {
			// the digits do not survive a double, and that is the documented behaviour:
			// an author who needs them writes the suffix
			expect( JSOX.parse( '9007199254740993' ) ).to.equal( 9007199254740992 );
			expect( JSOX.parse( '9007199254740993' ) ).to.equal( JSON.parse( '9007199254740993' ) );
		} );
		it( 'stays a number however long', function () {
			expect( JSOX.parse( '1234567890123456789012' ) ).to.equal( 1234567890123456789012 );
			expect( typeof JSOX.parse( '1234567890123456789012' ) ).to.equal( 'number' );
		} );
		it( 'stays a number in every radix', function () {
			expect( JSOX.parse( '0x1f9d1f9d1f9d1f9d' ) ).to.equal( 0x1f9d1f9d1f9d1f9d );
			expect( typeof JSOX.parse( '0x1f9d1f9d1f9d1f9d' ) ).to.equal( 'number' );
		} );
		it( 'keeps its sign', function () {
			expect( JSOX.parse( '-9007199254740993' ) ).to.equal( -9007199254740992 );
			expect( JSOX.parse( '[-12345678901234]' ) ).to.deep.equal( [ -12345678901234 ] );
			expect( JSOX.parse( '{"id":-12345678901234}' ) ).to.deep.equal( { id:-12345678901234 } );
		} );
	} );

	describe( 'What the n suffix does', function () {
		it( 'makes a BigInt of exactly the digits written', function () {
			expect( JSOX.parse( '9007199254740993n' ) ).to.equal( 9007199254740993n );
			expect( JSOX.parse( '1234567890123456789012n' ) ).to.equal( 1234567890123456789012n );
			expect( JSOX.parse( '0x1f9d1f9d1f9d1f9dn' ) ).to.equal( 0x1f9d1f9d1f9d1f9dn );
		} );
		it( 'keeps the sign, which it used to drop', function () {
			expect( JSOX.parse( '-5n' ) ).to.equal( -5n );
			expect( JSOX.parse( '5n' ) ).to.equal( 5n );
			expect( JSOX.parse( '-9007199254740993n' ) ).to.equal( -9007199254740993n );
			expect( JSOX.parse( '-0x1f9d1f9d1f9d1f9dn' ) ).to.equal( -0x1f9d1f9d1f9d1f9dn );
		} );
		it( 'keeps the sign inside a container', function () {
			expect( JSOX.parse( '{a:-9007199254740993n}' ) ).to.deep.equal( { a:-9007199254740993n } );
			expect( JSOX.parse( '[-5n]' ) ).to.deep.equal( [ -5n ] );
		} );
	} );
} );

// An unquoted key that happens to be a keyword is an ordinary key, as it is in a
// JavaScript object literal.  It used to come back as '' unless it was the first key
// in the object: a completed keyword reaches the ':' with the word state already
// finished, and that state was excluded from the recovery that spells the keyword back
// out as text, so the name was empty.  Several of them in one object then collapsed
// onto that same '' key, and the last one won.
describe( 'Added in 1.2.131 - a keyword is usable as an object key', function () {
	it( 'keeps a keyword key that is not the first', function () {
		expect( JSOX.parse( '{a:1,true:2}' ) ).to.deep.equal( { a:1, true:2 } );
	} );
	it( 'keeps several keyword keys in one object', function () {
		expect( JSOX.parse( '{a:1,null:2,false:3}' ) ).to.deep.equal( { a:1, null:2, false:3 } );
		expect( JSOX.parse( '{true:1,false:2}' ) ).to.deep.equal( { true:1, false:2 } );
		expect( JSOX.parse( '{a:1,true:2,false:3,null:4}' ) )
			.to.deep.equal( { a:1, true:2, false:3, null:4 } );
	} );
	it( 'keeps every keyword', function () {
		expect( JSOX.parse( '{a:1,undefined:2}' ) ).to.deep.equal( { a:1, undefined:2 } );
		expect( JSOX.parse( '{a:1,NaN:2}' ) ).to.deep.equal( { a:1, NaN:2 } );
		expect( JSOX.parse( '{a:1,Infinity:2}' ) ).to.deep.equal( { a:1, Infinity:2 } );
	} );
	it( 'keeps a keyword key in a nested object', function () {
		expect( JSOX.parse( '{x:{true:1}}' ) ).to.deep.equal( { x:{ true:1 } } );
	} );
	it( 'still keeps the first key, and quoted keys', function () {
		expect( JSOX.parse( '{true:2}' ) ).to.deep.equal( { true:2 } );
		expect( JSOX.parse( '{"a":1,"true":2}' ) ).to.deep.equal( { a:1, true:2 } );
	} );
	it( 'leaves a key that merely starts with a keyword alone', function () {
		expect( JSOX.parse( '{a:1,truex:2}' ) ).to.deep.equal( { a:1, truex:2 } );
		expect( JSOX.parse( '{a:1,nullable:2}' ) ).to.deep.equal( { a:1, nullable:2 } );
	} );
	it( 'keeps a keyword key when the value is also a keyword', function () {
		expect( JSOX.parse( '{a:1,true:false}' ) ).to.deep.equal( { a:1, true:false } );
	} );
	it( 'is delivered the same way when streamed in pieces', function () {
		/** @type {unknown[]} */
		const values = [];
		const parser = JSOX.begin( value => values.push( value ) );
		parser.write( '{a:1,tr' );
		parser.write( 'ue:2} ' );
		expect( values ).to.deep.equal( [ { a:1, true:2 } ] );
	} );
} );
