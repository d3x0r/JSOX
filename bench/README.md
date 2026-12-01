# bench

What `test/benchmarks/` could never tell you: whether a change made things
slower.  Those files are mocha tests that print a timing and assert nothing, so
they record no figure and cannot pass or fail; they also run one to five million
iterations each, which is most of why `npm test` takes a minute.

This directory keeps the same workloads, adds the two kinds nothing there
covered -- a large document, and the stringify direction -- and records a
baseline that a later run is checked against.

## Running it

```sh
npm run bench                       # this working tree, against bench/baseline.json
npm run bench -- --save             # record this working tree as the baseline
npm run bench -- --tags             # the last 8 tags, oldest first
npm run bench -- --tags --last=12
npm run bench -- --tags --since=2025-11-01
npm run bench -- --tolerance=20     # how much slower than the baseline fails
```

`npm run bench` exits non-zero when a workload is more than the allowed
percentage slower than the baseline, so it can be a gate.  It is deliberately
not part of `npm test`.

`--refs` takes any tags or commits, so a step between two releases can be
narrowed down commit by commit.

`--native=<path to vfs_module.cjs>` adds the C parsers in the sack addon as two
more columns, on exactly the same documents.  It only `require`s an addon you
have already built -- it runs no build and does not regenerate the amalgam --
and because of that it compares one native build against the library versions
rather than sweeping native history, which would need a build per version.

A tag sweep needs nothing built and checks nothing out: each tag's library is a
single file that `git show <tag>:lib/jsox.js` prints, and that file is what was
published, so it is also the right thing to measure.

## Reading the numbers

Every figure is a **ratio**: the time that workload took, divided by the time
the built-in `JSON.parse` took on a fixed reference document *in the same
process*.  Lower is better, and `1.000` means "as long as the reference
workload".

The ratio, rather than milliseconds, is what makes a recorded baseline worth
having.  A figure in milliseconds says as much about the machine, the node
build and what else was running as it does about the parser, so it cannot be
compared with one recorded a year ago on a different machine.  Dividing by a
yardstick measured in the same process at the same moment takes most of that
out.

The iteration counts are fixed constants in `corpus.cjs`, so the ratio is
comparable between runs even though it is not a per-parse figure: workloads with
a low iteration count (the large document, parsed five times) have large ratios
because the reference workload runs 200,000 times.

Each version runs in a process of its own -- otherwise what one version did to
the JIT and the heap colours the next -- three times over by default, and the
fastest figure for each workload is kept.  The fastest is the run least
disturbed by whatever else the machine was doing; a mean would mostly measure
the interference.

## The class workloads

`config.cjs` adds three workloads this repository needs and JSON6 does not:
documents that define 200 and 800 named classes and then use each of them, and a
stringify case over 800 differently shaped objects.  Before `c1727b4` (1.2.130)
three lookups in the parser and the stringifier were linear scans of every class
defined so far, so the cost grew with the number of classes rather than with the
size of the document.  Two class counts, because one cannot show that.

## Files

| file | |
| --- | --- |
| `config.cjs` | what differs between this repository and its sibling: the library path, which tags count, any extra workloads |
| `corpus.cjs` | the documents and values, with where each one came from |
| `one.cjs` | times one version on one workload, in a process of its own, and prints a line of JSON |
| `run.cjs` | drives `one.cjs`, compares against the baseline or sweeps tags, prints the table |
| `baseline.json` | the recorded figures, and the tolerance |

## What the history looks like

Recorded with `npm run bench -- --tags --since=2025-04-01 --repeats=2` on node
v22.13.0.  Same ratios as above; lower is better.

```
workload           1.2.122  1.2.123  1.2.124  1.2.125  1.2.126  1.2.127  1.2.129  1.2.130
nested-object        1.681    1.757    1.722    1.709    1.938    1.865    1.864    2.103
nested-array         1.266    1.229    1.295    1.262    1.414    1.492    1.408    1.595
simple-string        0.768    0.804    0.797    0.821    0.900    0.841    0.900    1.034
escaped-string       0.662    0.639    0.644    0.605    0.666    0.694    0.692    0.825
number               0.369    0.347    0.366    0.353    0.476    0.454    0.453    0.585
object-number        0.717    0.748    0.743    0.750    0.870    0.866    0.857    0.930
decimal-object       0.899    0.922    0.931    0.916    0.962    1.063    1.050    1.169
hex-array            0.745    0.755    0.783    0.795    0.932    0.938    0.881    0.978
varied-keys          4.956    5.200    5.201    5.108    5.040    5.251    5.046    5.233
large-doc-2.2mb      2.507    2.686    2.751    2.765    3.020    3.043    2.831    2.865
w-nested-object      7.170    7.285    7.242    7.327    8.131    7.934    8.267    8.776
w-nested-array       8.209    8.308    8.603    8.266    9.282    9.501    9.164    9.887
w-string             3.232    3.432    3.165    3.426    4.179    4.310    4.171    4.604
w-escaped            3.161    3.254    3.119    3.256    3.987    3.847    4.113    4.587
w-number             2.602    2.581    2.512    2.545    3.510    3.369    3.321    3.984
w-varied-keys        3.974    4.126    3.906    3.892    4.741    4.637    4.595    5.083
w-large-doc          5.521    5.358    5.452    5.443    5.427    5.468    5.277    5.432
classes-200          0.558    0.563    0.571    0.572    0.861    0.897    0.848    0.512
classes-800          1.609    1.643    1.690    1.605    2.518    2.616    2.355    1.073
w-shapes-800         0.314    0.303    0.295    0.315    0.291    0.285    0.310    0.290
```

Two steps cost something, and one change bought a great deal back:

- **1.2.125 to 1.2.126** costs 5-40%, across parsing and writing alike, and it
  also made the class documents half again as expensive.
- **1.2.129 to 1.2.130** costs a further 5-20% on the ordinary workloads.
- **The class lookups in 1.2.130 (`c1727b4`) are worth it.**  `classes-800`
  went 2.355 to 1.073, better than any earlier version, and the win grows with
  the number of classes rather than being a flat percentage: at 200 classes it
  is 1.7x, at 800 classes 2.2x.  That is the point of having both sizes here.
  The change also undid the class-document regression 1.2.126 introduced.

So the recent work traded a few percent on every document for a large,
scale-dependent win on the documents that define many classes.  Whether that
was a good trade depends on the documents, which is the kind of question these
figures exist to answer.

`w-large-doc` is flat across every version, and `w-shapes-800` is flat too --
the stringifier's own class matching was indexed in the same commit, but with
800 shapes each written twice there is not enough repetition for it to show.
