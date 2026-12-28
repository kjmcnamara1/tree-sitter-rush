; inherits: ruby
; Shell parts of rush. Ruby parts use tree-sitter-ruby's queries (see tree-sitter.json).
(command name: (command_name) @function.call)
(word) @string.special
(shell_string) @string
(raw_string) @string
(expansion "$" @punctuation.special)
(expansion (variable_name) @variable.builtin)

; Ruby globals rush maps to env vars (`is_env_global` in rush's src/ruby.rs).
((global_variable "$" @punctuation.special (variable_name) @variable.builtin)
  (#match? @variable.builtin "^[A-Z][A-Z0-9_]*$")
  (#not-any-of? @variable.builtin "LOAD_PATH" "LOADED_FEATURES" "PROGRAM_NAME" "DEBUG" "VERBOSE" "FILENAME"))
(env_name) @variable
(redirect_operator) @operator
(pipeline "|" @operator)
(list operator: _ @operator)
(background "&" @operator)
