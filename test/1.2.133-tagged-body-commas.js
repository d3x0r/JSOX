'use strict';
const { expect } = require( 'chai' );
const JSOX = require( "../lib/jsox.js" );

// The object rules said a repeated comma in a tagged body is an error and cited
// `map{a:1,,b:2}`.  A registered type skips repeated and leading commas exactly as a
// plain object does -- nothing would generate an empty slot there, and an entry with no
// key and no value is not a thing a Map can hold.  The rule belongs to the body of an
// *unregistered* tag, which is read as a class definition (#31).
describe( 'Added in 1.2.133 - commas in a tagged body', function () {
	it( 'skips repeated and leading commas in a registered type', function () {
		expect( [ ...JSOX.parse( 'map{a:1,,b:2}' ) ] ).to.deep.equal( [ [ 'a', 1 ], [ 'b', 2 ] ] );
		expect( [ ...JSOX.parse( 'map{,a:1}' ) ] ).to.deep.equal( [ [ 'a', 1 ] ] );
	} );
	it( 'skips them in a plain object, as it always has', function () {
		expect( JSOX.parse( '{ a:123,,b:456 }' ) ).to.deep.equal( { a:123, b:456 } );
	} );
	it( 'still rejects a comma before a plain object’s first field', function () {
		expect( () => JSOX.parse( '{,a:123}' ) ).to.throw( Error );
	} );
	it( 'still rejects one in an unregistered tag’s body', function () {
		// read as a class definition, where an empty slot would have to be positional
		expect( () => JSOX.parse( 'thing{a:1,,b:2}' ) )
			.to.throw( Error, /mixes named and positional/ );
	} );
} );
