'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// A document that uses a tag registers it, so the rest of that document -- and the
// rest of a stream -- can use it.  parse() pools its parsers and resets one per
// document, and those registrations used to survive the reset, so the next document
// could no longer define the tag.  A registration the application made is a different
// thing and stays.
describe( 'Added in 1.2.131 - a tag the data registered does not outlive the document', function () {
	it( 'lets the next document define a tag the last one used', function () {
		// this pair used to throw "State error; comma in field name and/or lost the class"
		expect( JSOX.parse( 'point{x:1,y:2}' ) ).to.deep.equal( { x:1, y:2 } );
		expect( JSOX.parse( 'point{x,y} [point{3,4}]' ) ).to.deep.equal( [ { x:3, y:4 } ] );
	} );
	it( 'does not depend on the order the documents arrive in', function () {
		expect( JSOX.parse( 'pair{a,b} [pair{1,2}]' ) ).to.deep.equal( [ { a:1, b:2 } ] );
		expect( JSOX.parse( 'pair{a:9,b:8}' ) ).to.deep.equal( { a:9, b:8 } );
		expect( JSOX.parse( 'pair{a,b} [pair{1,2}]' ) ).to.deep.equal( [ { a:1, b:2 } ] );
	} );
	it( 'repeats a document any number of times with the same result', function () {
		for( let i = 0; i < 3; i++ )
			expect( JSOX.parse( 'rep{x,y} rep{1,2}' ) ).to.deep.equal( { x:1, y:2 } );
	} );

	describe( 'within one stream the tag still applies', function () {
		it( 'keeps a defined tag across values', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSOX.begin( v => got.push( v ) );
			p.write( 'point{x,y} ' );
			p.write( 'point{1,2} ' );
			p.write( 'point{3,4} ' );
			expect( got ).to.deep.equal( [ { x:1, y:2 }, { x:3, y:4 } ] );
		} );
		it( 'keeps a tag that only the data registered', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSOX.begin( v => got.push( v ) );
			p.write( 'q{a:1} ' );
			p.write( 'q{a:2} ' );
			expect( got ).to.deep.equal( [ { a:1 }, { a:2 } ] );
		} );
		it( 'drops it on an explicit reset()', function () {
			/** @type {unknown[]} */
			const got = [];
			const p = JSOX.begin( v => got.push( v ) );
			p.write( 'point{x:1,y:2} ' );
			p.reset();
			p.write( 'point{x,y} point{3,4} ' );
			expect( got ).to.deep.equal( [ { x:1, y:2 }, { x:3, y:4 } ] );
		} );
	} );

	it( 'lets the application register the conversion for a tag the data used', function () {
		// the synthetic registration used to be indistinguishable from a real one, so
		// this threw "Existing fromJSOX has been registered for prototype"
		const p = JSOX.begin();
		p.parse( 'pt{x:1}' );
		function Pt() {}
		expect( () => p.fromJSOX( 'pt', Pt, function ( field, val ) { return val; } ) ).to.not.throw();
	} );
	it( 'still refuses a second registration of the same name', function () {
		const p = JSOX.begin();
		function Pt() {}
		p.fromJSOX( 'pt2', Pt, function ( field, val ) { return val; } );
		expect( () => p.fromJSOX( 'pt2', Pt, function ( field, val ) { return val; } ) )
			.to.throw( /Existing fromJSOX/ );
	} );
} );
