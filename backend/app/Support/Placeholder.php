<?php

namespace App\Support;

/**
 * تولید تصاویر placeholder به‌صورت SVG data-URI — پورتِ نسخه‌ی فرانت‌اند
 * (src/lib/placeholder.js) تا آواتار و تصاویر نمونه با UI هماهنگ باشند.
 */
class Placeholder
{
    private const PALETTES = [
        ['#0b2545', '#12708f'],
        ['#071932', '#1d5fd8'],
        ['#0d1526', '#0e5a75'],
        ['#103358', '#22e1ff'],
        ['#0a1020', '#2e7dff'],
    ];

    private const GLYPHS = [
        'pipe' => '<path d="M18 52h20a8 8 0 0 0 8-8V28a8 8 0 0 1 8-8h28" stroke-width="7" stroke-linecap="round" fill="none"/><rect x="14" y="44" width="10" height="16" rx="2"/><rect x="76" y="12" width="10" height="16" rx="2"/>',
        'bolt' => '<path d="M56 8 26 54h20l-6 38 34-50H52l4-34z"/>',
        'wrench' => '<path d="M74 20a16 16 0 0 0-20 20L26 68a7 7 0 0 0 10 10l28-28a16 16 0 0 0 20-20l-9 9-8-2-2-8 9-9z" />',
        'drop' => '<path d="M50 12c14 18 22 28 22 40a22 22 0 1 1-44 0c0-12 8-22 22-40z"/>',
        'fan' => '<circle cx="50" cy="50" r="8"/><path d="M50 42c0-14 4-22 14-22s10 16-4 22M42 50c-14 0-22-4-22-14s16-10 22 4M58 50c14 0 22 4 22 14s-16 10-22-4M50 58c0 14-4 22-14 22s-10-16 4-22"/>',
        'gauge' => '<path d="M20 66a30 30 0 1 1 60 0" fill="none" stroke-width="8" stroke-linecap="round"/><path d="M50 62 66 38" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="66" r="6"/>',
        'hardhat' => '<path d="M16 62a34 34 0 0 1 68 0z"/><rect x="10" y="62" width="80" height="9" rx="4"/><path d="M42 30h16v14H42z"/>',
        'box' => '<path d="M50 10 88 30v40L50 90 12 70V30z" fill="none" stroke-width="6"/><path d="M12 30l38 20 38-20M50 50v40" stroke-width="5" fill="none"/>',
    ];

    private static function hash(string $str): int
    {
        $h = 0;
        $len = mb_strlen($str);
        for ($i = 0; $i < $len; $i++) {
            $h = ($h * 31 + mb_ord(mb_substr($str, $i, 1))) & 0x7fffffff;
        }
        return abs($h);
    }

    public static function image(string $seed = 'x', string $label = '', string $glyph = 'wrench', int $w = 800, int $h = 600): string
    {
        [$c1, $c2] = self::PALETTES[self::hash($seed) % count(self::PALETTES)];
        $g = self::GLYPHS[$glyph] ?? self::GLYPHS['wrench'];
        $tx = $w / 2 - 90;
        $ty = $h / 2 - 110;
        $labelSvg = $label
            ? '<text x="' . ($w / 2) . '" y="' . ($h - 46) . '" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="30" fill="rgba(230,245,255,.9)" direction="rtl">' . htmlspecialchars($label) . '</text>'
            : '';
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $w . ' ' . $h . '" width="' . $w . '" height="' . $h . '">'
            . '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' . $c1 . '"/><stop offset="1" stop-color="' . $c2 . '"/></linearGradient>'
            . '<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(120,220,255,.13)" stroke-width="1"/></pattern>'
            . '<radialGradient id="hl" cx="50%" cy="42%" r="55%"><stop offset="0" stop-color="rgba(34,225,255,.35)"/><stop offset="1" stop-color="transparent"/></radialGradient></defs>'
            . '<rect width="' . $w . '" height="' . $h . '" fill="url(#bg)"/><rect width="' . $w . '" height="' . $h . '" fill="url(#grid)"/><rect width="' . $w . '" height="' . $h . '" fill="url(#hl)"/>'
            . '<g transform="translate(' . $tx . ' ' . $ty . ') scale(1.8)" fill="rgba(215,245,255,.92)" stroke="rgba(215,245,255,.92)">' . $g . '</g>'
            . $labelSvg . '</svg>';
        return 'data:image/svg+xml;charset=utf-8,' . rawurlencode($svg);
    }

    public static function avatar(string $name = '؟'): string
    {
        [$c1, $c2] = self::PALETTES[self::hash($name) % count(self::PALETTES)];
        $parts = preg_split('/\s+/', trim($name));
        $letters = '';
        foreach (array_slice($parts, 0, 2) as $p) {
            $letters .= mb_substr($p, 0, 1);
        }
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">'
            . '<defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' . $c1 . '"/><stop offset="1" stop-color="' . $c2 . '"/></linearGradient></defs>'
            . '<rect width="120" height="120" rx="28" fill="url(#a)"/>'
            . '<text x="60" y="76" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-weight="700" font-size="42" fill="rgba(235,248,255,.95)">' . htmlspecialchars($letters) . '</text></svg>';
        return 'data:image/svg+xml;charset=utf-8,' . rawurlencode($svg);
    }
}
