vim.pack.add { 'https://github.com/Mirsmog/real-icons.nvim' }

-- ponytail: picks the last version folder by name, so 2.0.9 beats 2.0.10 if both linger after an update
local flow = vim.fn.glob('~/.vscode/extensions/thang-nm.flow-icons-*', false, true)

require('real-icons').setup {
    pack = 'flow',
    packs = {
        flow = { type = 'vscode', path = flow[#flow], theme = 'flow-deep' },
    },
    integrations = {
        neo_tree = true,
        telescope = true,
        bufferline = true,
        lualine = true,
    },
}
