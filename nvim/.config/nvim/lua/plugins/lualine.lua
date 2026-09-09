vim.pack.add({
    'https://github.com/nvim-tree/nvim-web-devicons',
    'https://github.com/nvim-lualine/lualine.nvim',
})

local colors = {
    gray      = '#44475a',
    lightgray = '#5f6a8e',
    orange    = '#ffb86c',
    purple    = '#bd93f9',
    red       = '#ff5555',
    yellow    = '#f1fa8c',
    green     = '#50fa7b',
    white     = '#f8f8f2',
    black     = '#000000',
}

require('lualine').setup {
    options = {
        icons_enabled = true,
        theme = {
            normal = {
                a = { bg = colors.purple, fg = colors.black, gui = 'bold' },
                b = { bg = colors.lightgray, fg = colors.white },
                c = { bg = colors.black, fg = colors.white },
            },
            insert = {
                a = { bg = colors.green, fg = colors.black, gui = 'bold' },
                b = { bg = colors.lightgray, fg = colors.white },
                c = { bg = colors.black, fg = colors.white },
            },
            visual = {
                a = { bg = colors.yellow, fg = colors.black, gui = 'bold' },
                b = { bg = colors.lightgray, fg = colors.white },
                c = { bg = colors.black, fg = colors.white },
            },
            replace = {
                a = { bg = colors.red, fg = colors.black, gui = 'bold' },
                b = { bg = colors.lightgray, fg = colors.white },
                c = { bg = colors.black, fg = colors.white },
            },
            command = {
                a = { bg = colors.orange, fg = colors.black, gui = 'bold' },
                b = { bg = colors.lightgray, fg = colors.white },
                c = { bg = colors.black, fg = colors.white },
            },
            inactive = {
                a = { bg = colors.gray, fg = colors.white, gui = 'bold' },
                b = { bg = colors.lightgray, fg = colors.white },
                c = { bg = colors.black, fg = colors.white },
            },
        },
        component_separators = { left = '', right = '' },
        section_separators = { left = '', right = '' },
        disabled_filetypes = {
            statusline = {},
            winbar = {},
        },
        ignore_focus = {},
        always_divide_middle = true,
        always_show_tabline = true,
        globalstatus = false,
        refresh = {
            statusline = 1000,
            tabline = 1000,
            winbar = 1000,
            refresh_time = 16,
            events = {
                'WinEnter',
                'BufEnter',
                'BufWritePost',
                'SessionLoadPost',
                'FileChangedShellPost',
                'VimResized',
                'Filetype',
                'CursorMoved',
                'CursorMovedI',
                'ModeChanged',
            },
        }
    },
    sections = {
        lualine_a = { 'mode' },
        lualine_b = { 'branch', 'diff', 'diagnostics' },
        lualine_c = {},
        lualine_x = { 'encoding', 'fileformat', 'filetype' },
        lualine_y = { 'progress' },
        lualine_z = { 'location' }
    },
    inactive_sections = {
        lualine_a = {},
        lualine_b = {},
        lualine_c = { 'filename' },
        lualine_x = { 'location' },
        lualine_y = {},
        lualine_z = {}
    },
    winbar = {},
    inactive_winbar = {},
    extensions = {}
}
