vim.pack.add({ 'https://github.com/nvim-treesitter/nvim-treesitter' })

local treesitter = require('nvim-treesitter')
local configs = require('nvim-treesitter.config')

local ensure = {
    "c",
    "cpp",
    "lua",
    "vim",
    "vimdoc",
    "query",
    "markdown",
    "markdown_inline",
    "python",
    "javascript",
    "typescript",
    "tsx",
    "regex",
    "jsdoc",
    "zig",
}

local installed = configs.get_installed()



local missing = vim.iter(ensure)
    :filter(function(p) return not vim.tbl_contains(installed, p) end)
    :totable()
if #missing > 0 then
    treesitter.install(missing)
end

vim.api.nvim_create_autocmd('FileType', {
    callback = function(args)
        local lang = vim.treesitter.language.get_lang(args.match)
        if lang and vim.treesitter.language.add(lang) then
            vim.treesitter.start(args.buf, lang)
        end
    end,
})
