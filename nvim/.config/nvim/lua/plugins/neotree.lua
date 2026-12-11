vim.pack.add({
    {
        src = 'https://github.com/nvim-neo-tree/neo-tree.nvim',
        version = vim.version.range('3')
    },
    'https://github.com/nvim-lua/plenary.nvim',
    'https://github.com/MunifTanjim/nui.nvim',
    'https://github.com/nvim-tree/nvim-web-devicons',
})

vim.keymap.set("n", "<leader>e", "<Cmd>Neotree toggle<CR>")

require("neo-tree").setup({
    window = {
        position = "left",
    },
    event_handlers = {
        {
            -- the tree opens full-height, so push an open terminal back under it
            event = "neo_tree_window_after_open",
            handler = function()
                for _, win in ipairs(vim.api.nvim_tabpage_list_wins(0)) do
                    if vim.bo[vim.api.nvim_win_get_buf(win)].filetype == "snacks_terminal" then
                        local height = vim.api.nvim_win_get_height(win)
                        vim.api.nvim_win_call(win, function() vim.cmd.wincmd("J") end)
                        vim.api.nvim_win_set_height(win, height)
                    end
                end
            end,
        },
    },
    default_component_configs = {
        indent = {
            with_expanders = true,
            expander_collapsed = "",
            expander_expanded = "",
            expander_highlight = "NeoTreeExpander",
        },
    },
    filesystem = {
        scan_mode = "deep",
        filtered_items = {
            hide_dotfiles = false,
            hide_hidden = true,
            hide_by_name = {},
            hide_by_pattern = {},
        },
        follow_current_file = true,
        group_empty_dirs = true, -- this collapses empty folders visually
    },
})
