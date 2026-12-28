/**
 * @file Rush grammar for tree-sitter
 * @author 
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

export default grammar({
  name: "rush",

  rules: {
    // TODO: add the actual grammar rules
    source_file: $ => "hello"
  }
});
