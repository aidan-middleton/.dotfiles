vim.pack.add { 'https://github.com/Mirsmog/real-icons.nvim' }

require('real-icons').setup {
    pack = 'flow',
    packs = {
        flow = { type = 'vscode', path = vim.fn.expand('~/.local/share/flow-icons'), theme = 'flow-deep' },
    },
    integrations = {
        neo_tree = true,
        telescope = true,
        bufferline = true,
        lualine = true,
    },
}
