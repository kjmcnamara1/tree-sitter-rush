; inherits: ruby
; Shell parts of rush. Ruby parts use tree-sitter-ruby's queries (see tree-sitter.json).
(command name: (command_name) @function.call)
(word) @string.special
(shell_string) @string
(raw_string) @string
(expansion "$" @punctuation.special)
(expansion (variable_name) @variable.builtin)
(env_assignment) @variable
(redirect_operator) @operator
(pipeline "|" @operator)
(list operator: _ @operator)
(background "&" @operator)
