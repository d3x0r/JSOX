'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// An object or array in a key position is copied out as text and parsed as a
// document of its own (1.2.131).  A *tag* ahead of that bracket is part of the same
// key -- `map{tag{a:1}:x}`, `map{ref[1]:x}`, `map{ab[AAA]:x}` -- but the gatherer
// only started on a bracket with nothing collected before it, so a tag defeated it
// and the bracket opened a value instead.  Nothing said so: every one of those
// entries was silently dropped and the Map came back empty.
describe( 'Added in 1.2.132 - a tag on an object key', function () {
	it( 'takes a tagged object as a key', function () {
		expect( [ ...JSOX.parse( 'map{tag{a:1}:5}' ) ] ).to.deep.equal( [ [ { a:1 }, 5 ] ] );
	} );
	it( 'keeps two tagged keys apart', function () {
		expect( [ ...JSOX.parse( 'map{tag{a:1}:5,tag{a:2}:6}' ) ] )
			.to.deep.equal( [ [ { a:1 }, 5 ], [ { a:2 }, 6 ] ] );
	} );
	it( 'mixes with ordinary field names', function () {
		expect( [ ...JSOX.parse( 'map{a:1,tag{b:2}:3,c:4}' ) ] )
			.to.deep.equal( [ [ 'a', 1 ], [ { b:2 }, 3 ], [ 'c', 4 ] ] );
	} );
	it( 'takes a typed array as a key', function () {
		const m = JSOX.parse( 'map{ab[AAA]:5}' );
		const [ [ key, value ] ] = [ ...m ];
		expect( key ).to.be.instanceOf( ArrayBuffer );
		expect( value ).to.equal( 5 );
	} );
	it( 'still needs a type that can hold such a key', function () {
		// the message carries the key's whole text, tag included
		expect( () => JSOX.parse( '{tag{a:1}:5}' ) )
			.to.throw( Error, /needs a type that accepts one.*tag\{a:1\}/ );
	} );
	it( 'says so rather than dropping a reference used as a key', function () {
		// a reference key cannot work: the text is parsed as a document of its own,
		// and there is no outer document there for the path to point into.  It used
		// to come back as an empty Map with no complaint.
		expect( () => JSOX.parse( 'map{ref[1]:5}' ) ).to.throw( Error, /[Rr]eference/ );
	} );
	it( 'leaves a tag on a value alone', function () {
		expect( [ ...JSOX.parse( 'map{x:tag{a:1}}' ) ] ).to.deep.equal( [ [ 'x', { a:1 } ] ] );
	} );
	it( 'leaves a positional class value alone', function () {
		// `q{a,b}` is a definition, so the body that follows it is positional and the
		// brackets there are the value, not a key
		expect( JSOX.parse( 'q{a,b}q{tag{x:1},2}' ) ).to.deep.equal( { a:{ x:1 }, b:2 } );
	} );
	it( 'arrives the same way however the document is split', function () {
		const text = 'map{tag{id:1}:5} ';
		// from inside the body on.  A boundary that falls in or at the end of the
		// leading tag is a separate, older fault: an unquoted word that a write ends
		// on is delivered as a value of its own, so `map{a:1}` written as 'm' +
		// 'ap{a:1} ' gives the string 'm' and then a plain object with the tag lost.
		// Nothing in this change touches that path.
		for( let at = text.indexOf( '{' ) + 1; at < text.length; at++ ) {
			/** @type {unknown[]} */
			const got = [];
			const parser = JSOX.begin( v => got.push( v ) );
			parser.write( text.slice( 0, at ) );
			parser.write( text.slice( at ) );
			expect( got.length, 'split at ' + at ).to.equal( 1 );
			expect( [ ...got[0] ], 'split at ' + at ).to.deep.equal( [ [ { id:1 }, 5 ] ] );
		}
	} );
} );
