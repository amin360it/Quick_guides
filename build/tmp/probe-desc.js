'use strict';
const D = [];
for (const b of ['A', 'B', 'C']) D.push(...require('../newguides/bigbatch/batch' + b + '.data.js'));
const tails = [
  'Separate topics explain each decision, show concrete examples and finish with operational checks.',
  'Separate topics explain each decision, show concrete examples and close with a production checklist.',
  'Every topic is discussed on its own with concrete examples, failure analysis and production guidance.',
  'Each topic is treated separately with worked examples, failure analysis and a practical operations checklist.',
  'Worked examples, failure analysis and a practical operations checklist are included for every topic.',
  'The guide uses separated topics, practical examples, failure analysis and clear operational guidance.',
  'Practical examples, failure analysis and operational guidance are included for every separate topic.',
  'Every topic has a worked example, failure analysis and a practical operations checklist.',
  'Separate topics explain each decision with concrete examples and an operational checklist.',
  'Separated topics include concrete examples, failure analysis and operational guidance.',
  'Each topic has concrete examples, failure analysis and an operational checklist.',
  'Separate topics explain each decision with worked examples and operational checks.',
  'Each topic has examples, failure analysis and an operational checklist.',
  'Every topic includes examples, diagnosis and a practical checklist.',
  'Each topic includes examples, diagnosis and operational guidance.',
  'Every topic offers examples, diagnosis and a practical checklist.',
  'Separate topics include examples and operational guidance.',
  'Topics are separated with examples and operational guidance.',
];
for (const d of D) {
  const c = d.concepts;
  const cores = [
    `Learn ${d.subject}: ${c[0]}, ${c[1]}, ${c[2]} and ${c[3]}.`,
    `Learn ${d.subject}: ${c[0]}, ${c[1]}, ${c[2]} and ${c[3]} with practical guidance.`,
    `Learn ${d.subject}: ${c[0]}, ${c[1]} and ${c[2]} with practical guidance.`,
    `A practical ${d.subject} guide covering ${c[0]}, ${c[1]} and ${c[2]}.`,
    `A practical ${d.subject} guide covering ${c[0]} and ${c[1]}.`,
  ];
  const fits = [];
  for (const core of cores) for (const tail of tails) {
    const s = core + ' ' + tail;
    if (s.length >= 148 && s.length <= 156) fits.push(s);
  }
  console.log(d.key, fits.length ? fits.length + ' fits: ' + JSON.stringify(fits[0]) : 'NO FIT ' + cores.map((x) => x.length).join(','));
}
