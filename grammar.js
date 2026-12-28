/**
 * @file Rush grammar for tree-sitter: Ruby plus shell commands, pipelines and && / || lists.
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

import { createRequire } from 'node:module';

const ruby = createRequire(import.meta.url)('tree-sitter-ruby/grammar');

// Ruby's `|` is 50 and `&&` is 35: pipelines bind tighter than Ruby `|`, lists sit below both.
const PREC = { PIPELINE: 51, LIST: 34 };

export default grammar(ruby, {
  name: 'rush',

  // Appended after Ruby's externals so src/scanner.c keeps its token order.
  externals: ($, previous) => [...previous, $._command_start],

  rules: {
    _statement: ($, previous) => choice(previous, $._shell),

    _shell: $ => choice($.command, $.pipeline, $.list, $.background),

    // The scanner emits _command_start only when the line reads like a command (see src/scanner.c).
    command: $ => prec.right(seq(
      $._command_start,
      repeat($.env_assignment),
      field('name', $.command_name),
      repeat(field('argument', choice($._word, $.redirect))),
    )),

    // Ruby methods that look like keywords to Ruby but take a block in a pipe: `ls | then { it.count }`.
    _stage: $ => choice(
      $.command,
      $._arg,
      alias(seq(field('method', alias('then', $.identifier)), field('block', $.block)), $.call),
    ),

    // At least one side of every `|` is a command; `a | b` with two Ruby sides stays Ruby's binary.
    pipeline: $ => prec.left(PREC.PIPELINE, choice(
      seq(field('left', choice($.command, $.pipeline)), '|', field('right', $._stage)),
      seq(field('left', $._arg), '|', field('right', $.command)),
    )),

    list: $ => prec.left(PREC.LIST, choice(
      seq(field('left', choice($.command, $.pipeline, $.list)), field('operator', choice('&&', '||')), field('right', choice($.command, $.pipeline, $._arg))),
      seq(field('left', $._arg), field('operator', choice('&&', '||')), field('right', choice($.command, $.pipeline))),
    )),

    background: $ => seq(choice($.command, $.pipeline, $.list), '&'),

    // `NAME=` is one token so a bare command name never lexes as an assignment.
    env_assignment: $ => seq(
      field('name', alias(token(prec(1, /[A-Za-z_][A-Za-z0-9_]*=/)), $.env_name)),
      repeat(field('value', choice(
        alias(token.immediate(/([^\s|&;<>()'"`$\\]|\\.)+/), $.word),
        alias($._immediate_expansion, $.expansion),
        alias($._immediate_string, $.shell_string),
      ))),
    ),

    command_name: _ => /[^\s|&;<>()'"`$#{}\\]([^\s|&;<>()'"`${}\\]|\\.)*/,

    // shortcut: `a$b` parses as two words, not one concatenation; add a concatenation rule if queries need it.
    _word: $ => choice($.word, $.shell_string, $.raw_string, $.expansion),

    word: _ => token(prec(1, /([^\s|&;<>()'"`$#{}\\]|\\.)([^\s|&;<>()'"`${}\\]|\\.)*/)),

    shell_string: $ => seq('"', repeat($._string_part), token.immediate('"')),

    _immediate_string: $ => seq(token.immediate('"'), repeat($._string_part), token.immediate('"')),

    // shortcut: a `$` right before the closing quote (`"a$"`) is a parse error; widen string_content if that shows up.
    _string_part: $ => choice(
      alias(token.immediate(prec(1, /([^"\\$]|\\.|\$[^A-Za-z_{?"])+/)), $.string_content),
      alias($._immediate_expansion, $.expansion),
    ),

    raw_string: _ => /'[^']*'/,

    expansion: $ => seq('$', choice(
      $._expansion_name,
      seq(token.immediate('{'), $._expansion_name, token.immediate('}')),
    )),

    _immediate_expansion: $ => seq(alias(token.immediate('$'), '$'), choice(
      $._expansion_name,
      seq(token.immediate('{'), $._expansion_name, token.immediate('}')),
    )),

    // Split so `$` and the name highlight separately; queries pick the env-style ones (see queries/highlights.scm).
    global_variable: $ => seq('$', alias(
      token.immediate(/-[a-zA-Z0-9_]|[!@&`'+~=\/\\,;.<>*$?:"]|[0-9]+|[a-zA-Z_][a-zA-Z0-9_]*/),
      $.variable_name,
    )),

    _expansion_name: $ => alias(token.immediate(choice(/[A-Za-z_][A-Za-z0-9_]*/, '?')), $.variable_name),

    redirect: $ => choice(
      // prec 2 so `2>` beats `word` claiming the `2`.
      seq(field('operator', alias(token(prec(2, /[0-9]?>>?|&>>?|</)), $.redirect_operator)), field('destination', $._word)),
      field('operator', alias(token(prec(2, /[0-9]?>&[0-9]/)), $.redirect_operator)),
    ),
  },
});
