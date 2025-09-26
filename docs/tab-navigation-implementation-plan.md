# Tab Navigation Implementation Plan

## Overview
Convert the current multi-page category navigation to a single-page tabbed interface where users can explore different categories without leaving the home page.

## Current Architecture
- **Home Page**: Displays category cards that navigate to `/categories/[categoryId]`
- **Category Pages**: Separate pages for each category with map and filters
- **Navigation Flow**: Click category → Navigate to new page → View category content

## Target Architecture
- **Single Page App**: All category content displayed as tabs on home page
- **Tab System**: Click category → Open tab with content → Stay on same page
- **Smooth UX**: Instant tab switching without page reloads

## Implementation Steps

### Phase 1: Create Tab Infrastructure
1. **Create Tab Components** (`src/components/tabs/`)
   - `TabContainer.tsx` - Main container for tab system
   - `TabHeader.tsx` - Tab navigation/selector
   - `TabContent.tsx` - Content wrapper for each tab
   - `TabPanel.tsx` - Individual tab panel component

2. **Tab State Management**
   - Active tab tracking
   - Tab history for back/forward
   - Tab close functionality
   - Tab data caching

### Phase 2: Extract Category Page Logic
1. **Create Category Tab Component** (`src/components/categories/CategoryTab.tsx`)
   - Extract map section from category page
   - Extract filter logic
   - Extract stats display
   - Make component self-contained

2. **Create Reusable Components**
   - `CategoryFilters.tsx` - Subcategory and accessibility filters
   - `CategoryMap.tsx` - Map display with places
   - `CategoryStats.tsx` - Quick statistics display
   - `CategoryHeader.tsx` - Category title and actions

### Phase 3: Modify Home Page
1. **Update HomePage Component** (`app/page.tsx`)
   - Add tab container below category grid
   - Update category click handler to open tabs
   - Remove navigation to separate pages
   - Add tab state management

2. **Category Selection Logic**
   ```typescript
   - Change: window.location.href = `/categories/${category.id}`
   - To: openCategoryTab(category)
   ```

### Phase 4: Tab Features
1. **Tab Navigation**
   - Tab header with category icons/names
   - Active tab highlighting
   - Close tab button (X)
   - Tab overflow handling (scrollable)

2. **Tab Content**
   - Lazy loading of tab content
   - Maintain filter state per tab
   - Independent map state per tab
   - Loading states

### Phase 5: Mobile Optimization
1. **Responsive Design**
   - Full-screen tabs on mobile
   - Swipe gestures for tab switching
   - Bottom tab navigation on mobile
   - Collapsible category grid

2. **Touch Interactions**
   - Swipe between tabs
   - Pull to refresh
   - Touch-friendly tab controls

### Phase 6: Performance Optimization
1. **Code Splitting**
   - Dynamic import for tab content
   - Lazy load map components
   - Preload adjacent tabs

2. **State Optimization**
   - Cache tab data
   - Preserve scroll position
   - Minimize re-renders

## Technical Implementation Details

### Component Structure
```
src/
├── components/
│   ├── tabs/
│   │   ├── TabContainer.tsx
│   │   ├── TabHeader.tsx
│   │   ├── TabContent.tsx
│   │   └── TabPanel.tsx
│   ├── categories/
│   │   ├── CategoryTab.tsx
│   │   ├── CategoryFilters.tsx
│   │   ├── CategoryMap.tsx
│   │   ├── CategoryStats.tsx
│   │   └── CategoryHeader.tsx
│   └── ...
└── app/
    ├── page.tsx (modified)
    └── categories/ (can be removed after migration)
```

### State Management
```typescript
interface TabState {
  activeTabId: string | null;
  openTabs: TabData[];
  tabHistory: string[];
}

interface TabData {
  id: string;
  categoryId: string;
  category: Category;
  filters: FilterState;
  mapState: MapState;
  lastUpdated: Date;
}
```

### Key Functions
1. `openCategoryTab(category)` - Opens a new tab or switches to existing
2. `closeTab(tabId)` - Closes a tab and switches to previous
3. `switchTab(tabId)` - Changes active tab
4. `updateTabFilters(tabId, filters)` - Updates filters for specific tab
5. `refreshTabData(tabId)` - Refreshes map data for a tab

## UI/UX Considerations

### Desktop Layout
```
┌─────────────────────────────────────┐
│         Header & Quick Actions      │
├─────────────────────────────────────┤
│                                     │
│         Category Grid               │
│         (7 categories)              │
│                                     │
├─────────────────────────────────────┤
│ [☕ בתי קפה] [🏨 בתי מלון] [X] [+] │ <- Tab Headers
├─────────────────────────────────────┤
│                                     │
│  ┌─────────┬──────────────────┐    │
│  │ Filters │   Map Display    │    │ <- Tab Content
│  │         │                  │    │
│  │         │                  │    │
│  └─────────┴──────────────────┘    │
│                                     │
└─────────────────────────────────────┘
```

### Mobile Layout
```
┌──────────────┐
│    Header    │
├──────────────┤
│  Categories  │
│    Grid      │
├──────────────┤
│              │
│  Tab Content │
│   (Map/      │
│   Filters)   │
│              │
├──────────────┤
│ [☕][🏨][🍽️] │ <- Bottom Tab Bar
└──────────────┘
```

## Benefits
1. **Improved UX**: No page navigation, instant category switching
2. **Better Context**: Users can compare categories easily
3. **Faster**: No page reloads, cached data
4. **Mobile Friendly**: Swipe between categories
5. **Reduced Complexity**: Single page architecture

## Migration Strategy
1. Implement new tab system alongside existing pages
2. Test thoroughly with feature flag
3. Gradually migrate users
4. Remove old category pages once stable

## Testing Requirements
1. **Unit Tests**
   - Tab state management
   - Tab switching logic
   - Filter preservation

2. **Integration Tests**
   - Category selection → Tab opening
   - Multiple tabs management
   - Data persistence

3. **E2E Tests**
   - Full user flow with tabs
   - Mobile gestures
   - Performance metrics

## Accessibility
- Keyboard navigation (Tab, Arrow keys)
- ARIA labels for tabs
- Screen reader announcements
- Focus management
- High contrast mode support

## Performance Targets
- Tab switch: < 100ms
- Initial tab load: < 500ms
- Memory usage: < 50MB per tab
- Smooth 60fps animations

## Timeline Estimate
- Phase 1-2: 2 days (Component creation)
- Phase 3-4: 2 days (Integration)
- Phase 5-6: 1 day (Optimization)
- Testing: 1 day
- **Total: ~6 days**

## Risks & Mitigations
1. **Risk**: Complex state management
   - **Mitigation**: Use React Context or Zustand for centralized state

2. **Risk**: Performance with multiple tabs
   - **Mitigation**: Lazy loading, virtualization, tab limits

3. **Risk**: Mobile memory constraints
   - **Mitigation**: Limit open tabs, aggressive cleanup

## Success Criteria
- [ ] All categories accessible via tabs
- [ ] No page navigation required
- [ ] < 500ms tab load time
- [ ] Mobile swipe navigation working
- [ ] All existing functionality preserved
- [ ] Lighthouse score > 90
- [ ] Zero accessibility violations

## Next Steps
1. Review and approve plan
2. Set up development branch
3. Create tab component structure
4. Begin Phase 1 implementation