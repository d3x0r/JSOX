'use strict';

// What `bench/run.cjs` needs to know about this repository.

// A document that defines many named classes and then uses each of them, which
// is the shape c1727b4 (1.2.130) set out to speed up: before it, three of the
// lookups in the parser and the stringifier were linear scans of every class
// defined so far, so the cost grew with the number of classes rather than with
// the size of the document.  Two class counts, because one cannot show that.
function classDocument( classCount, usesEach ) {
	const definitions = [], uses = [];
	for( let i = 0; i < classCount; i++ )
		definitions.push( 'c' + i + '{id,name,v,ok}' );
	for( let use = 0; use < usesEach; use++ )
		for( let i = 0; i < classCount; i++ )
			uses.push( 'c' + i + '{' + use + ',"row ' + use + '",' + ( use * 1.5 ) + ',true}' );
	return definitions.join( ' ' ) + ' [' + uses.join( ',' ) + ']';
}

// Objects with many different field sets, so that the stringifier's own class
// matching has many candidates to get through for each object it writes.
function manyShapes( shapeCount, each ) {
	const out = [];
	for( let i = 0; i < shapeCount; i++ ) {
		const one = { id:i, name:'row ' + i };
		one[ 'f' + i ] = i * 1.5;
		one[ 'g' + i ] = ( i % 2 ) === 0;
		for( let k = 0; k < each; k++ ) out.push( one );
	}
	return out;
}

module.exports = {
	// shown in the report
	name: 'JSOX',
	// the single file `git show <tag>:<libPath>` pulls out of each tag, which has
	// to be a self-contained CommonJS module exporting parse() and stringify()
	libPath: 'lib/jsox.js',
	// tags to consider in a `--tags` sweep
	tagFilter: /^\d+\.\d+\.\d+$/,
	// workloads beyond the shared set in corpus.cjs; `make` is called in the
	// process that times the workload, for the reason corpus.cjs explains
	extraWorkloads: [
		{ name:'classes-200',  iters:20, builtin:false, from:'(new)',
		  make:() => ( { text:classDocument( 200, 10 ) } ) },
		{ name:'classes-800',  iters:20, builtin:false, from:'(new)',
		  make:() => ( { text:classDocument( 800, 2 ) } ) },
		{ name:'w-shapes-800', iters:20, op:'stringify', builtin:false, from:'(new)',
		  make:() => ( { value:manyShapes( 800, 2 ) } ) },
	]
};
