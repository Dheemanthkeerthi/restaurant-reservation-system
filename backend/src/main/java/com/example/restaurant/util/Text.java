package com.example.restaurant.util;

public final class Text {
    private Text() {
    }

    /** Lower-cased, trimmed text; empty string when null. Used for simple search matching. */
    public static String norm(String s) {
        return s == null ? "" : s.trim().toLowerCase();
    }

    public static boolean contains(String value, String term) {
        return value != null && value.toLowerCase().contains(term);
    }
}
