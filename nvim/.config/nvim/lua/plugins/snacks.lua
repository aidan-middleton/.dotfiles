vim.pack.add { 'https://github.com/folke/snacks.nvim' }

require('snacks').setup { indent = { enabled = true } }

vim.keymap.set({ 'n', 't' }, '<C-/>', function() Snacks.terminal.toggle() end, { desc = 'Toggle terminal' })
