import React, { useState, useEffect, useRef, useMemo } from "react";
import styles from "./SearchBar.module.css";
import SearchIcon from "../../assets/icons/searchIcon";
import SuggestionMenu from "./SuggestionMenu";
import { type Suggestion } from "../../utils/suggestions";

type SearchBarSize = "small" | "medium" | "large" | "compact";

interface SearchBarProps {
  onSearch?: (query: string) => void;
  suggestions?: Suggestion[];
  /** Controlled value — when set, SearchBar is a controlled filter input. */
  value?: string;
  /** Fired on every keystroke (and on clear/select) — use for live filtering. */
  onValueChange?: (query: string) => void;
  onSelectSuggestion?: (suggestion: Suggestion) => void;
  size?: SearchBarSize;
  /** Enable debug mode for easier testing and styling */
  debug?: boolean;
  /** Placeholder text */
  placeholder?: string;
  /** Keep suggestions dropdown open for styling/testing - prevents auto-close */
  keepOpen?: boolean;
  /** Additional CSS class for parent override */
  className?: string;
  /** Map branding: swap the leading search glyph for the TD logo. */
  brand?: boolean;
  /** Fired when the clear (X) button is pressed. */
  onClear?: () => void;
  /** Make the brand logo a button (map About panel trigger). */
  onLogoClick?: () => void;
  /** Force-show the clear X with an empty field (e.g. to close an open panel). */
  forceClear?: boolean;
}

/**
 * Centralized search bar component for artists, shops, and locations.
 * Features:
 * - Mobile-optimized touch interactions
 * - Keyboard navigation (arrow keys, enter, escape)
 * - Debug mode for easier testing
 * - Grouped suggestions by type
 */
export default function SearchBar({
  onSearch,
  suggestions = [],
  onSelectSuggestion,
  value,
  onValueChange,
  size = "medium",
  debug = false,
  placeholder = "Search by artist, shop, city, or country...",
  keepOpen = false,
  className,
  brand = false,
  onClear,
  onLogoClick,
  forceClear,
}: SearchBarProps) {
  const [internalQuery, setInternalQuery] = useState(keepOpen ? "test" : "");
  const query = value !== undefined ? value : internalQuery;
  const setQuery = (next: string) => {
    if (value === undefined) setInternalQuery(next);
    onValueChange?.(next);
  };
  const [showSuggestions, setShowSuggestions] = useState(keepOpen);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filter and group suggestions by type
  const filteredSuggestions = useMemo(() => {
    // If keepOpen is true and no query, show all suggestions (or first 20 for performance)
    if (keepOpen && !query.trim()) {
      const allSuggestions = suggestions.slice(0, 20);
      const grouped: Record<string, Suggestion[]> = {
        artist: [],
        shop: [],
        location: [],
      };
      allSuggestions.forEach(suggestion => {
        grouped[suggestion.type]?.push(suggestion);
      });
      return [...grouped.artist, ...grouped.shop, ...grouped.location];
    }

    // If no query, return empty (unless keepOpen is true, handled above)
    if (!query.trim()) return [];

    // Normalize query for filtering
    const normalizedQuery = query.toLowerCase().trim().replace(/^@/, "");

    if (!normalizedQuery) return [];

    // Filter suggestions that match the query
    const filtered = suggestions.filter(suggestion => {
      const labelMatch = suggestion.label
        .toLowerCase()
        .includes(normalizedQuery);
      const detailMatch = suggestion.detail
        ?.toLowerCase()
        .includes(normalizedQuery);
      return labelMatch || detailMatch;
    });

    // Group by type for better organization
    const grouped: Record<string, Suggestion[]> = {
      artist: [],
      shop: [],
      location: [],
    };

    filtered.forEach(suggestion => {
      grouped[suggestion.type]?.push(suggestion);
    });

    // Flatten with artists first, then shops, then locations
    return [...grouped.artist, ...grouped.shop, ...grouped.location];
  }, [query, suggestions, keepOpen]);

  // Handle click outside to close suggestions (disabled when keepOpen is true)
  useEffect(() => {
    if (keepOpen) return; // Don't close when keepOpen is enabled

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
        setHighlightedIndex(-1);
      }
    };

    // Support both mouse and touch events for mobile
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [keepOpen]);

  // Auto-scroll the active suggestion into view (menu items carry ids).
  useEffect(() => {
    if (highlightedIndex >= 0) {
      document
        .getElementById(`sb-suggestion-${highlightedIndex}`)
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex]);

  // Update highlighted index when filteredSuggestions change
  useEffect(() => {
    if (query.trim() && filteredSuggestions.length > 0) {
      setHighlightedIndex(0);
    } else if (query.trim()) {
      setHighlightedIndex(-1);
    }
  }, [query, filteredSuggestions.length]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newQuery = e.target.value;
    setQuery(newQuery);

    // Always show suggestions when there's a query
    if (newQuery.trim()) {
      setShowSuggestions(true);
      // Highlight will be updated by useEffect when filteredSuggestions updates
    } else if (keepOpen) {
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
      setHighlightedIndex(-1);
    }
  };

  const selectSuggestion = (suggestion: Suggestion) => {
    setQuery(suggestion.label);

    // Don't close if keepOpen is enabled
    if (!keepOpen) {
      setShowSuggestions(false);
      setHighlightedIndex(-1);
    }

    if (onSelectSuggestion) {
      onSelectSuggestion(suggestion);
    } else {
      onSearch?.(suggestion.label);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      e.key === "ArrowDown" &&
      showSuggestions &&
      filteredSuggestions.length > 0
    ) {
      e.preventDefault();
      setHighlightedIndex(prev =>
        prev < filteredSuggestions.length - 1 ? prev + 1 : 0
      );
      return;
    }

    if (
      e.key === "ArrowUp" &&
      showSuggestions &&
      filteredSuggestions.length > 0
    ) {
      e.preventDefault();
      setHighlightedIndex(prev =>
        prev > 0 ? prev - 1 : filteredSuggestions.length - 1
      );
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (showSuggestions && filteredSuggestions.length > 0) {
        const index = highlightedIndex >= 0 ? highlightedIndex : 0;
        selectSuggestion(filteredSuggestions[index]);
      } else if (query.trim() !== "") {
        onSearch?.(query);
        setShowSuggestions(false);
      }
      return;
    }

    if (e.key === "Escape") {
      if (!keepOpen) {
        setShowSuggestions(false);
        setHighlightedIndex(-1);
        inputRef.current?.blur();
      }
    }
  };

  const handleInputFocus = () => {
    // Always show suggestions when focused if there's a query or if keepOpen is true
    if (query.trim() || keepOpen) {
      setShowSuggestions(true);
    }
  };

  const sizeClass = styles[size] || "";
  const iconSizeClass =
    styles[`icon${size.charAt(0).toUpperCase() + size.slice(1)}`] || "";

  return (
    <div
      className={`${styles.searchBar} ${sizeClass} ${keepOpen ? styles.keepOpen : ""} ${brand ? styles.brand : ""} ${className || ""}`}
      ref={wrapperRef}
      data-debug={debug ? "true" : undefined}
      data-keep-open={keepOpen ? "true" : undefined}
      data-testid="search-bar"
    >
      <div className={styles.inputWrapper}>
        <span
          className={`${styles.icon} ${iconSizeClass} ${brand ? styles.brandIcon : ""}`}
          aria-hidden={brand ? undefined : "true"}
        >
          {brand ? (
            onLogoClick ? (
              <button
                type="button"
                className={styles.brandButton}
                onClick={onLogoClick}
                aria-label="About the Trad Directory"
              >
                <img src="/TRAD-NEW-SMALL.svg" alt="Trad Directory" />
              </button>
            ) : (
              <img src="/TRAD-NEW-SMALL.svg" alt="Trad Directory" />
            )
          ) : (
            <SearchIcon />
          )}
        </span>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={handleInputFocus}
          placeholder={placeholder}
          className={styles.input}
          aria-label="Search"
          aria-autocomplete="list"
          aria-expanded={showSuggestions}
          aria-controls="search-suggestions"
          data-testid="search-input"
        />

        {(query || forceClear) && (
          <button
            className={styles.clearButton}
            onClick={() => {
              setQuery("");
              setShowSuggestions(false);
              setHighlightedIndex(-1);
              onClear?.();
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            type="button"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <line x1="4" y1="4" x2="12" y2="12" />
              <line x1="12" y1="4" x2="4" y2="12" />
            </svg>
          </button>
        )}

        {showSuggestions && filteredSuggestions.length > 0 && (
          <SuggestionMenu
            id="search-suggestions"
            className={styles.suggestionsList}
            itemIdPrefix="sb-suggestion"
            items={filteredSuggestions}
            activeIndex={highlightedIndex}
            onSelect={selectSuggestion}
            showTypeBadge={debug}
          />
        )}
      </div>
    </div>
  );
}
