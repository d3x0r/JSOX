<!-- A note for editing this file: GitHub Pages renders this README as the site's
     index page, and Jekyll runs Liquid over it before the markdown, where a doubled
     opening brace reads as the start of a variable and fails the build looking for a
     doubled closing one.  JSOX writes an object used as a Map key exactly that way,
     so those examples are wrapped in Liquid's raw tag.  The tag is tucked inside an
     HTML comment, which leaves nothing visible here or on the site.  Backticks are no
     help: Liquid never sees a code span, only the raw text. -->
# JSOX – JavaScript Object eXchange format.

[![buddy pipeline](https://app.buddy.works/d3ck0r-1/jsox/pipelines/pipeline/493635/badge.svg?token=60065f4e65bb4060abba4ed78e886e269a135fdbc7f1ae03ccc0e79af3cffe76 "buddy pipeline")](https://app.buddy.works/d3ck0r-1/jsox/pipelines/pipeline/493635)


100% Compatible reader for JSON.  JSOX.stringify cannot generate JSON
compatible output; it would lose all the features anyway; use existing
`JSON.stringify()` if required, all JSON(JSON3/JSON5/JSON6) is valid JSOX.

JSOX adds Map, BigInt, Date, and TypeArray transport support, cyclic
objects, and includes keywords (5)'Infinity', (5)'NaN', (6)'undefined'.

JSOX adds optional processing of `typed` data.  Type names can be applied
to Objects, Arrays and Strings.  Type names are defined and provided with
to/from JSOX handlers by users of this library.   The data, decoded as
the object '{}', array '[]', or string '""' is passed to the fromJSOX 
handler, and the resulting value returned as the decoded object.
 
Typed-objects may also be emitted as a class-definition and then class-references.
A class-definition defines the fields in the object, and a class-reference would
provide the values for each field respectively.

A typed-object example: `v{ x, y } { a : v{1,2} }`, which decodes as `{ a : {x:1,y:2} }`.
It defines a template/class of object that has fields 'x', and 'y'.  Then
defines an object with a field A what is a object of type 'v', with values
(1), and (2).  This example does not gain any visible savings; savings 
comes when you have a lot of the same sort of record with the same field
names repeated often.


 * adds macro/class support for object field names.
 * adds support for bigint numbers; indicated with an 'n' suffix.
 * adds support for Date parsing and stringification; ISO dates as used are a sub-type of Number.
 * adds support for circular references.
 * typed-strings, typed-arrays, and typed-objects, for user defined types and to and from JSOX methods. [more](#jsox-typed-objects-typed-arrays-and-typed-strings)
 * C style commants; `//` and `/* */`.
 * string continuations using `\` at the end of the line removes the newline; Otherwise strings continue until the next quote.
 * `"`, `'`, ` `` `, are all valid quote pairings, with no differnce in meaning, other than the quotes they contain.
 * adds optional underscores in numbers, allowing user formatting of log numbers.
 * fields are canonically ordered, so all objects that have the same field names will have their names in the same order.  Keys in `Map()`s are not ordered.
 * a `Map()` is written as `map{field:value}`.  A string key is a field name; a number, boolean or bigint key is written
   as its text and comes back as a string (`1` returns as `'1'`).  A key that has no field name -- an object or an
   array -- is written as the value itself, <!-- {% raw %} -->`map{{id:1}:x}`<!-- {% endraw %} -->, where the bracket acts as the quote: the key is copied out
   to its matching close, counting nesting and stepping over strings and comments, and parsed on its own.  Only a type
   whose `from` handler takes the key can hold one, so <!-- {% raw %} -->`{{id:1}:x}`<!-- {% endraw %} --> on a plain object is an error.  The key is parsed
   by itself, so a tag defined earlier in the document is not in scope for it, and it comes back as a new object --
   equal to the original, not the same one.  A `null` or `undefined` key is still an error: `map{null:1}` is a keyword
   key, which is the string `'null'`, so there is no form that reads back as the key itself.
 * trailing commas are allowed, and silently ignored; repeated commas in an object are skipped the same way, while in an array they generate empty elements.
 * and of course `o === JSOX.parse(JSON.stringify(o))` should always be exactly true.


### Example Encoding

```
r = JSOX.stringify( o = { 
	a: "simple object"
	, b:3
	, c:new Date()
	, d:123n
	, e:null
	, f:undefined
	, g:NaN
	, h:Infinity
	, i:-Infinity
	, j:-0.302 
	, k:new Uint8Array(9)}, null, 3 );
cnsole.log( "pretty:", o, "=\n", r );

// -- output --
pretty:
{
      a: "simple object",
      b: 3,
      c: 2018-09-14T02:55:27-07:00,
      d: 123n,
      e: null,
      g: NaN,
      h: Infinity,
      i: -Infinity,
      j: -0.302,
      k: u8[AAAAAAAAAAA=]
}
```

**JSOX is a proposed replacement to JSON** that aims to make it easier for
*humans to write and maintain* by hand, while also transporting the correct
type of the data.  Humans, for example, wouldn't hand-code a base64 encoding 
for a TypedArray; however sending a mesh from a server to a client already 
processed as a typed buffer ready for WebGL consumption may be of use. 

The class/tag support is entirely optional, and while it's goal is to reduce redundancy,
which for large datasets of similar records can benefit, it has been argued
that gzip could just be used to reduce the size; However, this also reduces
the size of the data to be parsed on input, which gzip does not do.

JSOX is a **(super-sub)set of JavaScript**, although adds **no new data types**,
and **works with all existing JSON content**. Some features allowed in JSOX
are not directly supported by Javascript; although all javascript parsable
features can be used in JSOX, except functions or any other code construct, 
transporting only data saved as JSON.  Most ES6 structure can be parsed, 
with the extension of classes/macro-tags the reverse is not true.  It was true for
JSON6.

JSOX is a proposal for an official successor to JSON, and JSOX stringified 
content *will not* work with existing JSON parsers. For this reason, JSOX 
files use a new `.jsox` extension. *(TODO: new MIME type needed too.)*

The code is a **reference JavaScript implementation** for both Node.js
and all browsers. The code is derrived from JSON-6 sources.

## Why

Beyond the existing reasons for JSON5/JSON6 for their modifications; this
addresses the biggest shortcoming of JSON, which is the repetitive and redundant
specification of field names; especially when lots of the same sort of object
is represented.

This also aims to provide support for BigInt and Date format for less work
at the application layer.  **A method for handling typed array object members
should also be implemented**

(Historic Why below)

JSON isn’t the friendliest to *write*. Keys need to be quoted, objects and
arrays can’t have trailing commas, and comments aren’t allowed — even though
none of these are the case with regular JavaScript today.

That was fine when JSON’s goal was to be a great data format, but JSON’s usage
has expanded beyond *machines*. JSON is now used for writing [configs][ex1],
[manifests][ex2], even [tests][ex3] — all by *humans*.

[ex1]: http://plovr.com/docs.html
[ex2]: https://www.npmjs.org/doc/files/package.json.html
[ex3]: http://code.google.com/p/fuzztester/wiki/JSONFileFormat

There are other formats that are human-friendlier, like YAML, but changing
from JSON to a completely different format is undesirable in many cases.
JSON6’s aim is to remain close to JSON and JavaScript.


## Features

The following is the exact list of additions to JSON’s syntax introduced by
JSOX. **All of these are optional**.

 - Concise representation of dates and times including as much information as is
available for the timestamp(timezone).  

 - Supports encode and decode of `BigInt` numbers with no application overhead. 
 - reduces overhead from none-requires quotes for identifiers.
 - can further reduce overall output size by using macro tags.

## Caveats

`JSOX.stringify` will produce output that `JSON.parse` cannot handle; `JSOX.parse`
can always handle `JSON.stringify`.

### Summary of Changes from JSON6

  - `BigInt` encoding
  - ISO date/time Encoding/decoding (as part of `Number` format)
  - Adds classes(revive user types) and macro tags to reduce redundant information.

### Summary of Changes from JSON6/JSON

  - Keyword `undefined`
  - Objects/Strings back-tick quoted strings (no template support, just quotes); Object key names can be unquoted.
  - Strings - generous multiline string definition; all javascript character escapes work. \(`\x##`, `\0###`, `\u####`, `\u\{\}` \)
  - Numbers - underscore digit separation in numbers, octal and binary formats; all javascript number notations. ~~(Addtionally support leading `0` to interpret as octal as C, C++ and other languages support.)~~ A leading `0` is just a digit; see [Leading 0 Octal](#leading-0-octal).
  - Arrays - empty members
  - Streaming reader interface
  - (Twice the speed of JSON5; subjective)
  - interprets non-breaking space as a space.


## Additional support above JSON base

All items listed below are JSON5 additions if not specifed as JSON6.

### 

### ArrayBuffer/TypedArray

- (**JSOX**) Support transporting `ArrayBuffer` and `TypedArray` fields. This is implemented with constants as class user types applied prefixing an opening bracket '`[`' and encoding the binary data as a base64 string(without quotes) before the closing '`]`'.
  - these are prefix tags that can be applied.  `u8`, `u16`, `cu8`, `u32`, `s8`, `s16`, `s32`, `f32`, `f64`, `ab`; the array is a base64 string without quotes.
  - Base64 is as dense as is feasible; it's a 33% loss; where UTF-8 encoding of random bytes is 50% loss.  Something like base127 would be 7 bytes to 8 encoded bytes; and potential length penalty of 5 bytes.

### Objects

- Object keys can be unquoted if they do not have ':', ']', '[', '{', '}', ',', any quote or whitespace (including non-breaking space, which on the human side of things looks the same), and do not begin like a number.

- Object keys can be single-quoted, (**JSON6**) or back-tick quoted; any valid string 

- Object keys can be double-quoted (original JSON).

- Objects can have trailing and repeated commas, which are skipped; '`{ a:123,,b:456 }`' is the same as '`{ a:123,b:456 }`'.
  Nothing is nothing, so there is no behaviour to be ambiguous about, and a registered type's body is the same again
  ('`map{a:1,,b:2}`' is a two-entry `Map`): nothing would generate an empty slot there, and an entry with no key and no
  value is not a thing a `Map` can hold; a leading comma goes the same way there ('`map{,a:1}`' is a one-entry `Map`).
  A comma before the first field of a plain object is still an error ('`{,a:123}`'), and so is a repeated comma in the
  body of a tag that is *not* registered ('`thing{a:1,,b:2}`'), which is read as a class definition, where an empty
  slot would have to be a positional value.


[mdn_variables]: https://developer.mozilla.org/en/Core_JavaScript_1.5_Guide/Core_Language_Features#Variables

### Arrays

- Arrays can have trailing commas. If more than 1 is found, additional empty elements will be added.

- (**JSON6**) Arrays can have comma ( `['test',,,'one']` ), which will result with empty values in the empty places.

### Strings

- Strings can be double-quoted (as per original JSON).

- Strings can be single-quoted.

- Strings can be back-tick (`` ` ``) ([grave accent](https://en.wikipedia.org/wiki/Grave_accent)) -quoted.

- Strings can be split across multiple lines; just prefix each newline with a
  backslash. [ES5 [§7.8.4](http://es5.github.com/#x7.8.4)]

- (**JSON6**) all strings will continue keeping every character between the start and end, this allows multi-line strings 
  and keep the newlines in the string; if you do not want the newlines they can be escaped as previously mentioned.

### Numbers

- (**JSOX**) `BigInt` numbers are stringified and parsed as integers with a suffix of '`n`' per [ES2020](https://github.com/tc39/proposal-bigint).

- (**JSON6**) Numbers can have underscores separating digits '`_`' these are treated as zero-width-non-breaking-space. ([Proposal](https://github.com/tc39/proposal-numeric-separator) with the exception that `_` can preceed or follow `.` and may be trailing.)

- Numbers can be hexadecimal (base 16).  ( `0x` prefix )

- (**JSON6**) Numbers can be binary (base 2).  (`0b` prefix)

- (**JSON6**) Numbers can be octal (base 8).  (`0o` prefix)

- (**JSON6**) Decimal numbers can have leading zeros.  (`0` prefix followed by more numbers, without a decimal)  `0123` is `123`, not octal `83`; see [Leading 0 Octal](#leading-0-octal).

- Numbers can begin or end with a (leading or trailing) decimal point.

- Numbers can include `Infinity`, `-Infinity`, `NaN`. 

- Numbers can begin with an explicit plus sign.

- (**JSOX**) ~~Numbers can begin with multiple minus signs. For example, `----123` parses to `123`.~~  multiple negations are disallowed; support complicated other error conditions; and as a user-configuration format doesn't add a lot of value. `-NaN` can be accepted, but is just `NaN`.

### Dates

- (**JSOX**) Encodes date time with local timestamp information to recover as much information as the original date contained.  Is treated as a subtype of Number parsing; and are stored without quotes.

### Keyword Values

- (**JSON6**) supports '`undefined`' in addition to '`true`', '`false`', '`null`'.

### Comments

- Both inline (single-line using '`//`' (todo:or '#'?) ) and block (multi-line using `/* ... */` ) comments are allowed.
- (**JSOX**) single line comments using '`#`'; imposes required quoting for '`#`' as a field name.


```
// simple example, array buffer with 8 bytes
var ab = new ArrayBuffer([0,1,2,3,4,5,6,7]);
console.log( JSOX.stringify( {ab:new Float32Array(ab)} ) );

// example output
{ab:f32[AAECAwQFBgc=]}
```

#### Base64 Character Set

The following defines the characters used for base64 encoding and decoding.

```
	const encodings = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789$_'
   // previous to 1.2.106
	//const encodings = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
	const decodings = { '~':-1
		,'=':-1
		,'$':62
		,'_':63
		,'+':62
		,'-':62
		,'.':62
		,'/':63
		,',':63
	};

```

The high value characters have multiple possible variations based on evaluation of what was used in wikipedia; forming the most inclusive subset.
`~` or `=` may be used for string termination, or early string length.


#### Base64 vs UTF-8 Encoding

UTF-8, for character 0-127 requires 1 byte; 128-255 requires 2 bytes.  For random data 0-255, 1.5 bytes will, on average, be used
to represent the string.  So this is 150% larger than the original string.  Even if like a base 2^40 bits, which would encode 5 bytes 
into a single (very extended) utf8 encoding, each byte has the prefix of 2 bits `10xx xxxx`, which gives 6 bits per byte used.

Base64 is 6 bits per byte used, so instead of having a complex encoder, base64 is the optimal of 3:4 byte expansion (133%) which is 
the ideal that extra-long UTF-8 encoding could reach.

An alternative might be a base128 encoding, which would be close to utf-8, but would actually require 129 characters, one to indicate
the bytes that are unused.  7 bytes expand to 8, gathering the top bit of each of the 7 bytes of each one into one more byte; it could
be an optimal encoding using code points 0-128 (128 being the end terminator like '=' in base64).  But, this also mean that up to 5
bytes of waste may be included.  That is incomplete values at the end of the string have to be marked as unused.

## Pretty Images

[Updated Images](https://d3x0r.github.io/EBNF-Visualizer?https://d3x0r.github.io/JSOX/jsox2.ebnf)

Image produced by [EBNF Visualizer (Windows)](http://dotnet.jku.at/applications/Visualizer/#Down)
from [jsox.ebnf](jsox.ebnf)
![JSOX Value BNF](JSOX-Value.GIF "JSOX Values")
![JSOX Value BNF](Val.GIF "JSOX Values")
![JSOX Parser BNF](parser.GIF "JSOX Parser")
  

## Example conversion

The following is a contrived example, but it illustrates most of the features:

```js
{
    foo: 'bar',
    while: true,
    nothing : undefined, // why not?

    this: 'is a \
multi-line string',

    thisAlso: 'is a
multi-line string; but keeps newline',

    // this is an inline comment
    here: 'is another', // inline comment

    /* this is a block comment
       that continues on another line */

    hex: 0xDEAD_beef,
    binary: 0b0110_1001,
    decimal: 123_456_789,
    octal: 0o123,
    decimal: 001234, // with lead 0
    half: .5,
    delta: +10,
    negative : ---123,
    to: Infinity,   // and beyond!

    ,,,,,,  // some empty fields...

    finally: 'a trailing comma',
    oh: [
        "we shouldn't forget",
        'arrays can have',
        'trailing commas too',
    ],
}
```

This implementation’s own [package.jsox](package.jsox) is more realistic:

```js
// This file is written in JSOX syntax, naturally, but npm needs a regular
// JSON file, so compile via `npm run build`. Be sure to keep both in sync!

{
    name: 'JSOX',
    version: '0.1.105',
    description: 'JSON for the ES6 era.',
    keywords: ['json', 'es6'],
    author: 'd3x0r <d3x0r@github.com>',
    contributors: [
        // TODO: Should we remove this section in favor of GitHub's list?
        // https://github.com/d3x0r/JSOX/contributors
    ],
    main: 'lib/JSOX.js',
    bin: 'lib/cli.js',
    files: ["lib/"],
    dependencies: {},
    devDependencies: {
        gulp: "^3.9.1",
        'gulp-jshint': "^2.0.0",
        jshint: "^2.9.1",
        'jshint-stylish': "^2.1.0",
        mocha: "^2.4.5"
    },
    scripts: {
        build: 'node ./lib/cli.js -c package.JSOX',
        test: 'mocha --ui exports --reporter spec',
            // TODO: Would it be better to define these in a mocha.opts file?
    },
    homepage: 'http://github.com/d3x0r/JSOX/',
    license: 'MIT',
    repository: {
        type: 'git',
        url: 'https://github.com/d3x0r/JSOX',
    },
}
```


## Community

<a href="https://jsox.dev/"><img src="https://jsox.dev/badge/jsox-dev.png" alt="JSOX.dev - the JSOX reference" width="240" height="80"></a>

[jsox.dev](https://jsox.dev/) is a reference site for JSOX, maintained by
[rjlsoftware](https://github.com/rjlsoftware): a page for each syntax feature, type and
API call, a walkthrough of the Internet-Draft, and comparisons with JSON5, JSON6, YAML
and others.  Every example on it is parsed with the published package as part of its
build, and where the package and this README disagree, the page says what the package
does.  It also carries [converter and validator tools](https://jsox.dev/tools/), a
[playground](https://jsox.dev/playground/) that runs the package in the browser, a
[TextMate grammar](https://jsox.dev/ecosystem/editor-support/) for `.jsox` files, and a
[set of test vectors](https://jsox.dev/spec/test-vectors/) for anyone porting the parser.

JSOX is also written up as an Internet-Draft, maintained in
[d3x0r/jsox.rfc](https://github.com/d3x0r/jsox.rfc); the rendered editor's copy is at
[d3x0r.github.io/jsox.rfc](https://d3x0r.github.io/jsox.rfc/).  That is the text to read
for the format itself -- the [rfc.txt](https://github.com/d3x0r/JSOX/blob/master/rfc.txt)
kept in this repository is an earlier copy, and the notes further down cite it by its own
section numbering.

Join the [Google Group](http://groups.google.com/group/JSOX) if you’re
interested in JSOX news, updates, and general discussion.
Don’t worry, it’s very low-traffic.

The [GitHub wiki](https://github.com/d3x0r/JSOX/wiki) (will be) a good place to track
JSOX support and usage. Contribute freely there!

[GitHub Issues](https://github.com/d3x0r/JSOX/issues) is the place to
formally propose feature requests and report bugs. Questions and general
feedback are better directed at the Google Group.


## Usage

This JavaScript implementation of JSOX simply provides a `JSOX` object just
like the native ES5 `JSON` object.

To use from Node:

```sh
npm install jsox
```

```js
var JSOX = require('jsox');
```

To use in the browser (adds the `JSOX` object to the global namespace):

```html
<script src="node_modules/jsonx/lib/jsox.js"></script>
```

Then in both cases, you can simply replace native `JSON` calls with `JSOX`:

```js
var obj = JSOX.parse('{unquoted:"key",trailing:"comma",}');
var str = JSOX.stringify(obj); /* uses JSON stringify, so don't have to replace */
```

|JSOX Methods | return | parameters | Description |
|-----|-----|-----|----|
|parse| the first value| (string [,reviver]) | supports all of the JSOX features listed above, as well as the native [`reviver` argument][json-parse]. |
|stringify| string | ( value[,replacer[,space]] ) | converts object to JSOX.  [stringify][json-stringify] |
|stringifier |  Stringifier(methods below)| () | Gets a utility object that can stringify.  The object can have classes defined on it for stringification |
|escape | string | ( string ) | substitutes ", \, ', and \` with backslashed sequences. (prevent 'JSON injection') |
|begin| Parser(methods below) |(cb [,reviver] ) | create a JSOX stream processor.  cb is called with (value) for each value decoded from input given with write().  Optional reviver is called with each object before being passed to callback. |
|toJSOX  | none | (name,Function/Class,toCb) | For each object that matches the prototype, the name is used to prefix the type; and the cb is called to get toJSOX.  | Instead of setting prototype extensions, provides a way to register formatters for prototypes.  These are shared for all stringifier instances, and will throw an exception if duplicate set happens. |
|fromJSOX| none | (name,Function/Class,fromCb) | fromCb is called whenever the type 'name' is revived.  The type of object following the name is passd as 'this'. Will throw an exception if duplicate set happens. |
|addType  | none | (name,Function/Class[,toCb][,fromCb]) | register both to and from for the same name; either callback may be omitted.  (`registerToFrom` is the deprecated spelling and throws.) |
|reset| none | () | Reset to/from types on JSOX global parser and stringifier. (should be reserved for tests) |


|Stringifier method | return | parameters | Description |
|-------|------|-----|----|
|stringify | string | (value[,replacer[,space]] ) | converts object to JSOX attempting to match objects to classes defined in stringifier.  [stringify][json-stringify] |
|toJSOX  | none | (name,Function/Class,toCb) | For each object that matches the prototype, the name is used to prefix the type; and the cb is called to get toJSOX.  | Instead of setting prototype extensions, provides a way to register formatters for prototypes.  These only applied to this one stringifier instance, and will throw an exception if duplicate set happens. |
|setQuote | none | ( quote ) | the argument passed is used as the default quote for strings and identifiers as required. |
|defineClass | none | ( name, object ) | Defines a class using name 'name' and the fields in 'object'.  This allows defining for some pre-existing object; it also uses the prototype to test (if not Object), otherwise it matches based on they Object.keys() array. |


|Parser Methods | parameters | Description |
|-----|-----|-----|
|write | (buffer) | add data to the parser stream |
|reset| () | When an error is thrown from parsing a stream, the parser must be reset using `reset()`, otherwise it will continue throwing an error. |
|parse | (buffer) | use a parser instance to parse a single message |
|currentRef | () | Returns an object containing `{o:, f:}` where `o` is the object containing the field being revived, and `f` is the name of the field being revive; together this pair makes a reference to a value.  |
|fromJSOX| (name,Function/Class,fromCb) | fromCb is called whenever the type 'name' is revived.  The type of object following the name is passd as 'this'. Will throw an exception if duplicate set happens. |


#### Registering `toJSOX` : `JSOX.toJSOX()` or `stringifier.toJSOX()`

`function toJSOX( name, Type, customEmitterCallback )`

  - name is a string
  - Type is the type which should be encoded as this name.
  - customEmitterCallback is called when one of these types is encountered.  The callback should return a string
    to emit.

`toJSOX()` registers a handler to convert a type to JSOX.  This method is used to avoid modification of prototypes; would require instead 
that ojects that have a toJSOX know of the JSOX module instead.  The result of the callback should be a string, and is up to the
toJSOX method to include quotes if it is a string value.  Any string may result that is valid JSOX.

Registering the same name more than once throws an error.

``` js
function stringTest() {
	this.a = 3;
	this.b = 4;
}
stringifierTest.prototype.toString = function(stringifier) {
	// 
	return `a is ${this.a} b is ${this.b}`;
}

JSOX.toJSOX( "stringTest", stringTest, function(stringifier) { return '"' + this.toString() + '"' } );
```

The callback specified is passed the current value to stringify as `this`, and the current stringifier is passed
as the first argument.  If the structure contains cyclic references, the provided stringifier is required to be used
instead of `JSOX.stringify()` or a new instance of a stringifier when encoding the sub-members of this object; otherwise,
the references do not properly refer to the root of the object.


#### Registering `fromJSOX` : `JSOX.fromJSOX()` or `parser.fromJSOX()`

`fromJSOX( name, type, callback )`

  - name is the tag text which triggers reviving this type.
  - type is the class or function used to create a `new type()`.  For a tagged object or array the instance is created with empty parameters; for a tagged *string* the payload is passed to the constructor, so a class that consumes it is built from it.
  - callback(field,val)  is called with `this` set to the object of the type specified, and `field` set as the current field name being revived, `val` is the value being set into the field.
    If field is `undefined` then this is the end of all fields being added to the object, and the `this` object may be changed to a different object; usually `if( field === undefined ) return this;`.

The callback is called after objects are completely revived; it is called when an array value is initially created, or immediately after resolving any other value.

The callback is therefore invoked **once per field** of a tagged object, and then once more with
`field === undefined`.  It is not a single "build the instance from the collected fields" call —
a callback written as though it were (one that ignores its arguments and returns a new instance)
runs for every field and overwrites each one.  A tagged string has no fields, so for that form the
callback is called just once, with the payload as `val`.

The callback is optional.  Omit it to have the revived fields assigned directly onto a
`new type()`, which is all a class that simply carries data needs; see `addType` below.

Registers a handler to convert recovered string, array or object from JSOX.  The converted data from the JSOX stream is passed as
'this'.  The result of the callback may be any type of value; the resulting value is used instead of the data converted from JSOX.
Returning `undefined` from the final (`field === undefined`) call leaves `this` in place rather than
discarding it.

Registering the same name more than once throws an error.

``` js
// this epects a string, as indicated by the above toJSOX output.

function stringTest() {
}

// if a field callback is specified, the function must either result with
// undefined, which prevents setting the value internally, or return the same
// or a new value for the value.
// if the field is 'undefined' then must instead return 'this' or a new object 
// to take the place of this one.

stringTest.fromJSOX = function(field,val) {
	if( field ) {
		console.log( "Resuurect from String:[%s]", val /*the payload*/ );
	} else
		return new stringTest( val );
}
JSOX.fromJSOX( "stringTest", stringTest, stringTest.fromJSOX );
```

#### Register toJSOX and fromJSOX for the same type : `JSOX.addType()`

`addType( name, Type [, toCb] [, fromCb] )`

Registers both to and from methods for a specified name, using the specified prototype to match during stringify.
Internally, calls the above functions with the parameters split as appropriate.

Registering the same name more than once for From or To throws an error.

Both callbacks are optional.  **A class that just carries data needs neither of them**: with
no `toCb` the instance's own fields are emitted as a tagged object, and with no `fromCb` the
instance is created with `new Type()` and those fields are assigned back onto it.  That is
what revives a class with a positional constructor — `THREE.Vector4`, say — as a real instance
whose methods work:

``` js
JSOX.addType( "Vector4", THREE.Vector4 );                 // nothing else required

JSOX.stringify( new THREE.Vector4( 1, 2, 3, 4 ) );        // 'Vector4{w:4,x:1,y:2,z:3}'
JSOX.parse( 'Vector4{w:4,x:1,y:2,z:3}' ).length();        // 5.477...
```

Supply `fromCb` only to do something the field-by-field default cannot.  Note that it is a
**per-field reviver**, called once for each field and then once with `field === undefined`
(see `fromJSOX` above) — it is *not* a one-shot "build the instance from these fields" hook.
A callback that ignores its arguments and returns a new instance is therefore called once per
field, and its return value replaces that field:

``` js
// WRONG for a tagged object: called per field, so every field becomes a half-built Pt
JSOX.addType( "Pt", Pt, undefined, function() { return new Pt( this.x, this.y ) } );

// right -- and for a class like this, passing no fromCb at all is righter still
JSOX.addType( "Pt", Pt, undefined, function( field, val ) {
	if( field === undefined ) return this;   // final call: settle the identity
	return val;                              // per field: store this value
} );
```

A typed *string* is the one case where the zero-argument form reads correctly, because there
are no fields to visit — the callback is called once, with the payload:

``` js

JSOX.addType( "stringTest", stringTest
	, function() { return '"' + this.toString() + '"' }
	, function( field, val ) {
		console.log( "Resurrect from String:[%s]", val /*the payload*/ );
		return new stringTest( val );  // some stringTest class with string initializer
	}
);
```

### JSOX typed-objects, typed-arrays, and typed-strings

typed-data is represented in the JSOX stream as \<identifier\>\[data\].  For objects, this is a document compression technique,
which reduces the size of data to process.  For arrays, internally, fixed types represent ES6 TypedArray types (`u8`, `s8`, `u16`, `f32`, etc);
Another internal type is '`ref`' which uses the array to have a list of element identifiers that define the path to the original object
reference.  Another, simple variation is to implement typed-strings, which allows `color"0x1234568"` to have a `fromJSOX` method that
is passed the string, and can result with a color object.

In each case, in the following example JSOX, the same 'color' fromJSOX 
method will be called.  It will be invoked with a string, with an array, 
with an object, with an object, and with an object respectively.

```js
var JSOX = require( "JSOX" );

function Color( r, g, b ) {
	this.r = r ?? 100;
	this.g = g ?? 150;
	this.b = b ?? 20;
}
function hex2( n ) { return n.toString(16).padStart(2,'0'); }

// notice that the literal quotes to result as output are returned by the
// encoder.  this allows the encoder to use an object {}, an array [] or a
// string "" to pass to the reviver function.
// the reviver is handed the payload as its `val` argument; `this` is a
// `new Color( payload )`, so a constructor that consumes the payload itself
// can just `return this` instead.
JSOX.addType( "color", Color
           , function() { return '"#'+hex2(this.r)+hex2(this.g)+hex2(this.b)+'"'; }
           , function( field, val ) {
           	const m = /^#(..)(..)(..)$/.exec( val );
           	return new Color( parseInt(m[1],16), parseInt(m[2],16), parseInt(m[3],16) );
           }
           );

var c = new Color();

JSOX.stringify( c ); // result is 'color"#649614"'
JSOX.parse( JSOX.stringify( c ) ); // result is   'Color { r: 100, g: 150, b: 20 }'  (console.log)

```

```js

// this are all variations which may be used to revive a color object
color"0x12345678"                   // typed-string
color[0x12,0x34,0x56,0x78]          // typed-array

// at a root level, the first 'color' definition encountered
// is used to create a field-name map.  Then later usages
// sould only specify the values.
color{r,g,b,a}            // typed-object definition
color{0x12,34,0x56,0x78}  // typed-object subsequent usage

// if no typed-object definition is required, then 
// the typed-object must never be used at a root level.

{ a : color{r:0x12,g:0x34,b:0x56,a:0x78} } // object containing typed-object fromJSOX only, no pre-field-definition
[ color{r:0x12,g:0x34,b:0x56,a:0x78} ]     // array containing typed-object fromJSOX only, no pre-field-definition
```

Typed strings have a caveat; at a root level, strings which are typed, MUST have 
unquoted-identifier strings indicating their type.  Because the closing quote is 
a definitive end-of-data marker, quoted strings at a root level always emit as a 
completed string; This also requires no space between the unquoted-identifier string
and the quoted data string. 

Typed-object and typed-arrays also require the identifer or string used for their
type information not be followed by a space before the opening '{', '\[' or quoted 
string. 

### More on Classes/Macro Tags - typed-object and typed-array

Macro Tags are similar to class names, but define a set of field names to use for each subsequent use of the same number.
The names used for class names and for Macro tags may overlap, and then the macro objects are also revived as specified
user types.  If only a Macro Tag is used, then all objects revived with that tag have the same prototype, which may be 
extended in-place for all such objects.

The definition of a Macro Tag is an identifer at the top level (before the JSOX data) followed immediately by an open brace ('`{`'),
whitespace is not allowed.  Within the open brace '`{`' until the close brace '`}`' is a list of names separated by commas.
If a colon(`:`) is encountered before the first comma(`,`) , then instead of behaving as a Macro definition, the
object is revived as a named user type class instead. 

All subsequent references to the defined tag are `<identifier>` followed by '`{`' until the close '`}`', is a list of comma separated values.  
Each value is assign the name in the order it was defined at the definition.  This is effectively a 'zip' operation between the names
specfied at the start, and the values specified later.

All objects created with a class/tag definition shares the same prototype.

``` bnf
tagdef : identifier '{' identifier [ ',' identifier ] ... '}'

```
A class revival is similar, but includes both the identifer and value for each entry.

``` bnf
userType : identifier '{' identifier ':' value [ ',' identifier ':' value ] ... '}'
```

Usage of tags is done by specifing their identifer followed by an open brace '{' in the value 
field of an object definition; or at a top level referencing the same tag name already defined.
For each field defined in the class, a value is expected.  If a value is not found, the field
will not be added, as if receiving `field:undefined`.

``` bnf
tag usage : ':' identifier '{' value [ ',' value ]... '}' 
```


``` js
//-- the following...
a{ firstField, secondField }
a{ 1, 2 }
//-- results as
{ firstField : 1, secondField : 2 }


//-- the following...
a { firstField, secondField }
[ a { 1, 2 }, a(5,6), a("val1","val2") ]
//-- results as
[ { firstField : 1, secondField : 2 }, { firstField : 5, secondField : 6 }, { firstField : "val1", secondField : "val2" } ]

```

Implementation of tags allows apply a class to arrays.  Arrays have a class of ArrayBuffer, or other TypedArray type.  The
representation path in an array and a reference type for the array. This allows circular encoding.

``` js
// this is a string with a reference.
{company:{name:"Example.com",employees:[{name:"bob"},{name:"tom"}],manager:ref["company","employees",0]}}

// The above 'ref[]' gets resolved into the same employee object...
OUT: ./file6.jsox { company:
   { name: 'Example.com',
     employees: [ /*a*/{ name: 'bob' }, { name: 'tom' } ],
     manager: /*a*/{ name: 'bob' } } }
```




### JSOX Streaming

A Parser that returns objects as they are encountered in a stream can be created.  `JSON.begin( dataCallback, reviver );`  The callback is called for each complete object in a stream of data that is passed.  

`JSOX.begin( cb, reviver )` returns an object with a few methods.

| Method | Arguments | Description | 
|:---|:---|:---|
| write | (string) | Parse string passed and as objects are found, invoke the callback passed to `begin()` Objects are passed through optional reviver function passed to `begin()`. |
| \_write | (string,completeAtEnd) | Low level routine used internally.  This does the work of parsing the passed string. Returns 0 if no object completed, 1 if there is no more data, and an object was completd, returns 2 if there is more data and a parsed object is found.  if completedAtEnd is true, dangling values are returned, for example "1234" isn't known to be completed, more of the number might follow in another buffer; if completeAtEnd is passed, this iwll return as number 1234.  Passing empty arguments steps to the next buffered input value. |
| value | () | Returns the currently completed object.  Used to get the completed object after calling \_write. |
| reset | () | If `write()` or `_write()` throws an exception, no further objects will be parsed becuase internal status is false, this resets the internal status to allow continuing using the existing parser.  ( May require some work to actually work for complex cases) |
| usePrototype | (className,protoType) | configure what prototypes to use for class recovery |


``` js
   // This is (basically) the internal loop that write() uses.
   var result
   for( result = this._write(msg,false); result > 0; result = this._write() ) {
      var obj = this.value();
      // call reviver with (obj)
      // call callback with (obj)
   }
```

``` js
// Example code using write
function dataCallback( value ) {
	console.log( "Value from stream:", value );
}
var parser = JSON.begin( dataCallback );

parser.write( '"Hello ' );   // a broken simple value string, results as 'Hello World!' 
parser.write( 'World!"' );
parser.write( '{ first: 1,' );   // a broken structure
parser.write( ' second : 2 }' );
parser.write( '[1234,12');  // a broken array across a value
parser.write( '34,1234]'); 
parser.write( '1234 456 789 123 523');  // multiple single simple values that are numbers
parser.write( '{a:1} {b:2} {c:3}');  // multiple objects

parser.write( '1234' );  // this won't return immediately, there might be more numeric data.
parser.write( '' ); // flush any pending numbers; if an object or array or string was split, throws an error; missing close.

parser.write( '1234' ); 
parser.write( '5678 ' );  // at this point, the space will flush the number value '12345678' 

```



### Extras

If you’re running this on Node, you can also register a JSOX `require()` hook
to let you `require()` `.jsox` files just like you can `.json` files:

```js
require('jsox/lib/require');
require('./path/to/foo');   // tries foo.jsox after foo.js, foo.json, etc.
require('./path/to/bar.jsox');
```

This module also provides a `jsox` executable (requires Node) for converting
JSOX files to JSON:

```sh
jsox -c path/to/foo.jsox    # generates path/to/foo.json
```

## Other Implementations

This is also implemented as part of npm [sack.vfs](https://www.npmjs.com/package/sack.vfs)
as a native code node.js addon.  This native javascript version allows usage in browsers.

C/C++ Amalgam version [jsox-wasm](https://www.github.com/d3x0r/jsox-wasm)

Possible release of amagamated source, native Node Addon (standalone).  (Amalagmanted source is for now in jsox-wasm repository).

Working on a WebAssembly version. [jsox-wasm](https://www.github.com/d3x0r/jsox-wasm)
The overhead of the string exchange between WASM and JS (strings, key names of objects), defeats any benefit from 0 garbage collected/managed parsing.

## Benchmarks

~~This is as fast as the javascript version of Douglas Crockford's reference implementation [JSON implementation][json_parse.js] for JSON parsing.~~

~~This is nearly double the speed of [JSON5](http://json5.org) implementation that inspired this (which is half the speed of Crockford's reference implementation).~~

~~This is half the speed of the sack.vfs native C++ node addon implementation (which itself is half the speed of V8's native code implementation, but they can cheat and build strings directly).~~


## Development

```sh
git clone https://github.com/d3x0r/jsox
cd jsox
npm install
npm test
```

As the `package.jsox` file states, be sure to run `npm run build` on changes
to `package.jsox`, since npm requires `package.json`.

The parser source is `src/jsox.mjs`; it is the only hand-edited file.  Everything
in `lib/` is generated from it by `npm run build`: `src-to-lib.mjs` stamps the
package version into `lib/jsox.mjs`, `mjs-to-cjs.mjs` derives `lib/jsox.js`, and
rollup produces the minified and gzipped variants.  Edits made directly in `lib/`
are overwritten on the next build.  The generated files are committed so that a
checkout works without a build step and a tagged release matches what was published.

Feel free to [file issues](https://github.com/d3x0r/jsox/issues) and submit
[pull requests](https://github.com/d3x0r/JSOX/pulls) — contributions are
welcome. If you do submit a pull request, please be sure to add or update the
tests, and ensure that `npm test` continues to pass.

## Continuous Integration Testing

Travis CI is used to automatically test the package when pushed to github. Recently .mjs tests have been
added, and rather than build a switch to test `mocha/test/*.js`  instead of just `*`, and depending on node version
switch the test command which is run, the older platforms were removed from testing.

The product of this should run on very old platforms also, especially `node_modules/jsox/lib/jsox.min.js`.

## Leading 0 Octal

A number with a leading `0` followed by more digits is decimal.  `0123` is `123`.  It is not octal (`83`), and it is not an error.

The rationale: JSOX is a data format, not source code.  The leading-zero-means-octal convention lives in
*source code lexers* (C, C++, Java, Perl, Ruby, Go, shell, Python 2, sloppy-mode JavaScript).  Every
*text-to-number conversion* routine, which is what a parser of a data format is, reads a leading zero as
just another decimal digit: `Number("0123")`, `parseInt("0123", 10)`, `parseFloat("0123")`, Python's
`int("0123")`, C's `strtol(s, 0, 10)` and `strtod()`, and Java's `Integer.parseInt("0123")` all give `123`.
None of them have ever produced `83`.

So the rule is simple, and it is the same rule that already governs the other number forms: **a numeric
token means what `Number()` says it means.**  `Number("0x1F")` is `31`, `Number("0o17")` is `15`,
`Number("0b101")` is `5`, and `Number("0123")` is `123`.  Legacy octal is the only interpretation
`Number()` has never accepted.  The only places JSOX departs from `Number()` are deliberate readability
extensions: `_` digit separators, a leading or trailing `.`, the `n` BigInt suffix, and date/time forms.

The alternatives were considered and rejected:

  - **Octal** silently changes the value, disagrees with `Number()`, and nobody hand-writing a
    configuration file expects `0123` to be `83`.  Anyone who actually wants octal has `0o123`.
    (Even file permission bits, the classic octal use case, end up as `3777` rather than `0777` once
    a sticky or setuid bit is involved.)
  - **Rejecting** leading zeros is what JSON, JSON5, strict-mode JavaScript, Python 3, and Rust do.  It
    loses nothing on the stringify side, since no serializer emits them, but it is strictly less friendly
    for hand-written files where zero padding is used for alignment, such as `[ 001, 002, 010 ]`.

The same stance applies to [JSON6](https://github.com/d3x0r/JSON6), and is stated in [rfc.txt](./rfc.txt) section 6.

## Changelog
- 1.2.134 (inprogress)
- 1.2.133
    - An object or array in key position with no `:value` after it was dropped, and the parse succeeded: `{{a:1}}`,
      `{[1,2]}`, `map{{a:1}}` and `map{{a:1}:1,{b:2}}` all came back missing that entry, and `{a:1,{b:2}}` came back
      as `{a:1}`.  The ':' is what takes a collected key as the field name, so reaching the close with one still
      pending means it named nothing; that is the same mistake a bare `{a}` makes, and it now gets the same "Object
      field name with no value" error.  A missing field name is an easy typo and this was losing the value in
      silence (#29).
    - The object rules in this file said a repeated comma in a tagged body is an error, citing `map{a:1,,b:2}`.  A
      registered type skips repeated and leading commas just as a plain object does; it is the body of an
      *unregistered* tag, read as a class definition, where an empty slot would have to be positional.  The rule says
      that now, and cites `thing{a:1,,b:2}` (#31).
    - A `Date` written as a `Map` key could not be read back.  A ':' joined a number as soon as a '-' had been seen,
      so the ':' that ends the key was swallowed and the value after it reported as unexpected -- `map{2026-01-02:x}`
      and every longer form with it.  ISO 8601 puts at most two colons in a time and one in a zone offset, and a 'Z'
      closes the literal, so the parser now knows where a date ends and the key separator begins.  The key arrives as
      its text, which is what a number, boolean or bigint key already does (#28).
    - A ':' at the top level had nothing to follow and said nothing about it.  A number completing there finishes
      the document's value, so the ':' was handed back to a reader that had already stopped and the rest of the text
      was dropped: `12:30` returned 12 and `03:04:05` returned 3.  Whoever writes those means a time, and a time needs
      its date -- RFC 3339 has no time-only form, and `new Date('03:04:05')` is an Invalid Date -- so this is a fault
      now.  A ':' inside a container is untouched, numeric keys (`{12:30}`) and class redefinition (`p:{c,d}`) with it.
    - A reference to a container that is still open came back as an internal placeholder when it was stored directly
      as a `Map` entry: `map{self:ref[]}` and `{m:map{up:ref[]}}` handed back a `DeferredRef` instead of the cycle
      they describe.  Such a reference is settled in a second pass, because the container's own revive may return a
      different object than the accumulator the path found -- but both halves of that pass looked only at properties,
      and `map`'s `from` handler stores a field with `set()`, so a `Map` entry was neither noted nor found.  Reference
      paths now read a `Map` through `get()` as well, so a forward reference between two entries resolves
      (`map{a:ref["b"],b:{x:1}}`) rather than yielding a placeholder.  The same blind spot attached an opening object
      to a `Map` as a property, so `map{k:{x:1}}` came back holding the entry *and* a stray own `k`.  The node addon
      resolves such a reference in a second pass of its own and was blind to a `Map` entry the same way; a path step
      into a `Map` that had not reached the key yet gave up there instead of deferring, which stopped the build and
      left the whole `Map` empty.  Both are fixed with it (#30).
- 1.2.132
    - fix switch(typeof) that cannot result with "null".
- 1.2.131
    - A tagged object with no fields parses.  The container is built from the tag's `protoCon` when the object opens, so the type is already applied by the time it closes; what was left was to let the reviver finish with it, which a reviver answers to a call with no field name by handing the container back -- `map`'s does `return this`.  That call was made with `new` instead, which gave the reviver a fresh plain object as `this` and the accumulator as its `field` argument, so `JSOX.parse('map{}')` threw `this.set is not a function` and logged two lines to the console on the way past.  `stringify` writes an empty `Map` as exactly `map{}`, so an empty `Map` could not survive a round trip.
    - An empty body under a tag nothing is registered for is a value too.  An unknown tag opens as a class definition and only something later in the body says otherwise -- the `:` handler has that recovery for `Tag{a:1}`, and the close now has the other half of it.  A definition with no fields names nothing and could never be instantiated, so an empty body is not one.  `thing{}` produced no value at all, and the value it should have produced stayed pending, so the next one in the stream overwrote it: `foo{} foo{a:1}` and `foo{} 8` each delivered only their second value.  The C parser in sack resolves it the same way.
    - A tag ahead of an object or array used as a key is part of that key: `map{tag{a:1}:x}`, `map{ref[1]:x}`, `map{ab[AAA]:x}`.  The key's text is collected from the bracket, and the bracket alone started it, so a tag defeated it and the bracket opened a value instead -- every one of those entries was silently dropped and the `Map` came back empty.  A reference used as a key now says so: the text is parsed as a document of its own, and there is no outer document there for the path to point into.
    - A number is a BigInt only when its literal carries the `n` suffix, which is what the C parsers in sack have always done.  A plain digit string used to be promoted once its text reached 14 characters, so `10000000000000` came back as a BigInt although a double holds it exactly; a whole number past 2^53 now arrives as the nearest double, as it does from `JSON.parse`, and `n` is how the digits are kept.
    - A negative BigInt keeps its sign; the sign is held apart from the collected digits and this path ignored it, so `-5n` parsed as `5n` and `-0x1f9d1f9d1f9d1f9dn` came back positive.  The C parser in sack had the same bug and is fixed too; the node addon no longer aborts the process when V8 refuses the collected text, it throws.
    - An unquoted keyword (`true`, `false`, `null`, `undefined`, `NaN`, `Infinity`) works as an object key wherever it appears; it parsed as `''` unless it was the first key in the object, so several of them collapsed onto one key.
    - `stringify` on a `Map` writes a boolean or bigint key as its text, as a number key already was, and says what it cannot write rather than failing somewhere inside the field-name code.
    - The object rules in this file said that repeated commas in an object throw; they are skipped, and always have been, so the rules say that now.
    - A tag is restored on parse without a stringify having run first.  The conversions that turn `map` and a regex tag back into a `Map` and a `RegExp` were registered only by the stringifier, which `parse()` never calls, so `JSOX.parse('map{a:1}')` in a process that only parses handed back a plain object wearing the tag's synthetic prototype.  `JSOX.parse(JSOX.stringify(m))` looked right only because the stringify had run first.
    - A `Map` key that has no field name -- an object or an array -- is written as the value itself and read back as the key: <!-- {% raw %} -->`map{{id:1}:x}`<!-- {% endraw %} -->, `map{[1,2]:x}`.  `stringify` used to fail inside the field-name code with `s.includes is not a function` for an object key, and spelled an array key out as its elements, so `[1,2]` and `[12]` both became the key `"12"` and one of the two entries was lost (#24).  The parser takes the opening bracket as the quote and copies the key out to its matching close, counting nesting and stepping over strings and comments.  The C parser in sack reads this form too: it lexes the key the same way and reports it with a `bNameIsComplex` flag on the value container, and the node addon parses that text to get the key.
    - Two things fell out of that key syntax: <!-- {% raw %} -->`{{a:1}:2}`<!-- {% endraw %} --> used to parse as `{'':2}`, and a bracket in a key position was counted rather than matched, so `{ [ my-key:3 } }` had a `}` close a `[`.  Both are errors now.
    - A tag that only the data registered does not outlive the document.  Using `point{x:1,y:2}` registers `point` so the rest of that document, and the rest of a stream, can use the tag; `parse()` resets a pooled parser per document and those registrations survived it, so the next document could no longer *define* the tag -- `point{x,y}` found the registration, took the collect-an-object path and failed with "State error; comma in field name and/or lost the class" (#22).  A registration the application made with `fromJSOX()` stays, and is no longer blocked by a tag the data used.
    - An object key that starts with `-` keeps its sign, and the sign no longer moves onto the value: a key like that is lexed as a number, so its sign was held in a flag that nothing claimed when the token became a field name, and `[{-1:5}]` gave `{'-1':5}` only for the first key in an object -- anywhere else it gave `{'1':-5}`.
    - `require('jsox/lib/jsox.min.js')` returns the library instead of `{}`.  The CJS source opens with a `var exports = {}` guard for use as a plain script, and that declaration made rollup's commonjs plugin leave the module's own `exports` alone: the bundle handed the parser a fresh local object and returned the empty one it had set up.  The guard now names its local something else, so the bundler has a plain `exports` to rewire (#23).
    - The minified CJS bundle no longer mangles property names.  It did, with a list of names held back by hand, and that list could not be right for a parser whose protocol *is* property names: `registerToJSOX`, `registerFromJSOX`, `registerToFrom` and `updateContext` were renamed off the public object, `__esModule` was renamed out from under rollup's own interop helper, and `JSOX.stringify` returned `undefined` for every input.  The bundle is about 300 compressed bytes larger and has the same surface as `lib/jsox.js`.
    - Nothing in the package points at a `.gz` any more.  `browser` named `lib/jsox.es6.js.gz`, and the rollup config derived both browser bundle names from that field with `/\.js$/` patterns that no longer matched it, so the minified and non-minified builds were written to that one path -- what shipped was a plain uncompressed file wearing a `.gz` name, which no bundler resolves and which a static server hands over with no `Content-Encoding`.  `browser` is now `lib/jsox.es6.mjs`, with `lib/jsox.es6.min.mjs` beside it (#23).
    - Every `.gz` is now built from the file it sits next to, by `lib-gzip.mjs` in `npm run build`.  They were written by a rollup plugin that had stopped running, so `lib/jsox.min.js.gz` and `lib/jsox.min.mjs.gz` had been shipping the library as it was several versions earlier.  A `.gz` is only ever a pre-compressed sibling, for a server that knows to serve it with `Content-Encoding: gzip`; `node lib-gzip.mjs --check` says whether they are in step.
- 1.2.130
    - A backslash before a lone CR now continues the string, as it already did for LF and CR LF; the character after the CR was read as an escape code, so `"a\<CR>bc"` gave a backspace, `'a\<CR>n'` a newline, and `"a\<CR>u..."` threw.  The C parsers in sack have the same fix.
    - Document the rationale for leading-zero numbers being decimal; correct the RFC grammar, which still described them as octal.
    - Parser source moved to `src/jsox.mjs`; `lib/jsox.mjs` is now generated by `npm run build` with the package version stamped in, so `JSOX.version` can no longer drift from `package.json`.
    - An object field name with no value now throws (`{a}` and `{a:1,b}` used to store the name under the key "null" or the previous field's name).
    - `begin()` no longer needs a callback; `write()` throws if there is none, since values can only leave it through the callback.
    - Build order is now src-to-lib, mjs-to-cjs, then `cli -c package.jsox`, so the CLI never runs against a stale `lib/`.
    - Vertical tab (U+000B) and form feed (U+000C) are whitespace between tokens, as in ECMAScript; line and paragraph separators now also terminate a number.
    - Error positions are now right: the column no longer starts one too high, `_` digit separators are counted, and lines are counted inside comments and strings and for CR, LS and PS as well as LF.  The C parser in sack has the same fix.
    - `stringify` quotes a string returned by a replacer, and the replacer receives the raw string rather than a quoted one; converter (`toJSOX`) output is still emitted as encoded text.
    - A block comment closes correctly after consecutive asterisks (`/***/`).
    - A root string split across `write()` calls is delivered before the next value in the same chunk, instead of being lost.
    - Revert stringifier behavior to emit bare regex again, when there are no flags; while keeping full `/<src>/<flags>` form for advanced options.
    - `stringify` with an indent now indents array elements one level deeper than the enclosing `[`; they used to sit at the parent's depth (objects were already correct).
    - A `fromJSOX` reviver that returns `undefined` from its final (`field === undefined`) call now leaves the revived object or array in place instead of replacing it with `undefined`, matching what the typed-string path already did.  Returning nothing can no longer discard everything just parsed.
    - Documented that the `fromJSOX`/`addType` reviver is a per-field callback, not a one-shot "build the instance from these fields" hook, and that a class which only carries data needs no callbacks at all — `addType( name, Class )` revives it as a real instance with its fields assigned.  The `addType`/`registerToFrom` examples taught the zero-argument form, which runs once per field and overwrites each one; they also used the deprecated `registerToFrom` name (it throws), passed `Color.prototype` where the class belongs, and gave the reviver a copy of the encoder.  Added regression tests for typed-object revival at the top level, nested, and in arrays, with and without a `to` encoder, and for a class with a positional constructor (the `THREE.Vector4` case).
    - fix `'\\\r'` as escaped newline.
- 1.2.129
    - Improve Regex encoding/decoding (still recovers old stringified versions as code only); save source and flags of expression.
- 1.2.128
    - Revert behavior of string-string revivals to create a proper class first.  (RegExp"/some-string/" is a good example)
- 1.2.127
    - Allow LS/PS characters to terminate a line comment.
    - Make NBSP behave more consistently instead of being ignored.
    - allow '/' followed by not '\*','/'  to be in unquoted strings.
- 1.2.126
    - Fix general parsing case of typed arrays w/o handlers.
    - Fix revival of tagged objects as a common prototype instead of Object.
    - Fix build process to generate products more smootly.
    - Extended test cases.
    - Fixed '+ #' and '- #' being treated as legitimate.
    - Fixed revival of nested-substituted objects (at least in a few simple cases). #18
    - fix decoding badly formed typed array buffer arguments.
    - fix handling references that refer to themselves (which are invalid); edge case just before 'references something that doesn't exist yet'.
    - handle references to primmitive values consistently - though they shouldn't be generated since strings and numbers are not unique objects.
    - add many fuzzy tests for conditions that shouldn't happen for even approximately right JSOX.
- 1.2.125
    - Fix double-ref emission on certain encodes.
- 1.2.124
    - fix typescript bindings, and inline documentation.
- 1.2.123
    - partial fix didn't fully fix partial values `fal` did not become a string.

Older changelog in [CHANGELOG.md](./CHANGELOG.md)

## License

MIT. See [LICENSE.md](./LICENSE.md) for details.

## Credits

http://github.com/json5/json5  Inspiring this JSON6 and subsequently this project.

[Douglous Crockford json parse]: https://github.com/douglascrockford/JSON-js/blob/master/json_parse.js

