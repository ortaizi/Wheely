'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Container } from '@/src/components/layout/Grid'
import { PrimaryButton, AccessibilityButton } from '@/src/components/ui/Button'
import { LocationPermissionDialog, useLocationPermission } from '@/src/components/location/LocationPermissionDialog'
import { AppLayout } from '@/src/components/layout/Navigation'
import { Typewriter } from '@/components/ui/typewriter'

export default function HomePage() {
  // Location permission management
  const {
    status: locationStatus,
    showDialog: showLocationDialog,
    showPermissionDialog,
    handleAllow,
    handleLater
  } = useLocationPermission()

  const categories = [
    {
      id: 'all',
      label: 'חיפוש כללי',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      )
    },
    {
      id: 'restaurants',
      label: 'מסעדות',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      )
    },
    {
      id: 'hotels',
      label: 'מלונות',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m0 0h2M3 21h2M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      )
    },
  ];

  const [activeCategory, setActiveCategory] = React.useState('all');
  const [searchQuery, setSearchQuery] = React.useState('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Mock data for recently viewed items
  const recentlyViewedItems = [
    {
      id: '1',
      name: 'תל אביב, ישראל',
      type: 'city',
      image: '/api/placeholder/40/40',
      accessibility: 'mixed'
    },
    {
      id: '2',
      name: 'מסעדת קפה נורא, תל אביב',
      type: 'restaurant',
      image: '/api/placeholder/40/40',
      accessibility: 'accessible'
    },
    {
      id: '3',
      name: 'מלון דן תל אביב',
      type: 'hotel',
      image: '/api/placeholder/40/40',
      accessibility: 'accessible'
    }
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node) &&
          searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        setIsSearchDropdownOpen(false);
      }
    };

    if (isSearchDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSearchDropdownOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEscapeKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSearchDropdownOpen(false);
        searchInputRef.current?.blur();
      }
    };

    if (isSearchDropdownOpen) {
      document.addEventListener('keydown', handleEscapeKey);
    }

    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isSearchDropdownOpen]);

  const handleSearchFocus = () => {
    setIsSearchDropdownOpen(true);
  };

  const handleNearbyClick = () => {
    setIsSearchDropdownOpen(false);
    if (locationStatus === 'granted') {
      window.location.href = '/places/nearby';
    } else {
      showPermissionDialog();
    }
  };

  const handleRecentItemClick = (item: typeof recentlyViewedItems[0]) => {
    setSearchQuery(item.name);
    setIsSearchDropdownOpen(false);
    console.log('Selected recent item:', item);
  };

  const renderHeroSection = () => (
    <div className="bg-white">
      {/* Hero Header */}
      <div className="max-w-4xl mx-auto px-6 py-12 text-center">
        <h1 className="text-center mb-8 hebrew-text max-w-5xl mx-auto" dir="rtl">
          <span className="block text-5xl md:text-6xl font-extrabold text-teal-600 leading-tight mb-3 text-center">
            פלטפורמת נגישות חכמה
          </span>
          <span className="block text-3xl md:text-4xl font-medium text-gray-700 leading-relaxed text-center">
            למצוא את המקומות שמתאימים לך
          </span>
        </h1>

        {/* Category Tabs */}
        <div className="mb-8">
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {categories.map((category) => (
              <button
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                className={`
                  px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 hebrew-text
                  min-h-[44px] flex items-center gap-2
                  ${activeCategory === category.id
                    ? 'bg-gray-100 text-gray-900 border border-gray-200'
                    : 'bg-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <span className="flex items-center justify-center">{category.icon}</span>
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-2xl mx-auto mb-8">
          <div className="relative">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="חפשו מקומות נגישים..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={handleSearchFocus}
              className={`
                w-full px-6 py-4 pr-24 text-lg
                border-2
                focus:outline-none
                transition-all duration-300 ease-in-out hebrew-text
                ${isSearchDropdownOpen
                  ? 'rounded-t-2xl border-b-0 border-primary-500 shadow-lg'
                  : 'rounded-2xl shadow-sm focus:shadow-lg hover:shadow-md'
                }
                ${!isSearchDropdownOpen ? 'border-gray-200 focus:border-primary-500' : ''}
              `}
              dir="rtl"
              role="searchbox"
              aria-label="חיפוש מקומות נגישים"
              aria-expanded={isSearchDropdownOpen}
              aria-haspopup="listbox"
            />

            <button
              onClick={() => {
                setIsSearchDropdownOpen(false);
                if (searchQuery.trim()) {
                  console.log('Searching for:', searchQuery, 'in category:', activeCategory);
                }
              }}
              className={`
                absolute left-2 top-2 bottom-2
                px-8 bg-primary-500 hover:bg-primary-600 text-white
                font-medium text-lg transition-all duration-200
                min-h-[48px] min-w-[48px] flex items-center justify-center
                shadow-md hover:shadow-lg transform hover:scale-105
                focus:outline-none focus:ring-4 focus:ring-primary-100
                ${isSearchDropdownOpen
                  ? 'rounded-tr-xl rounded-br-none rounded-tl-xl rounded-bl-xl'
                  : 'rounded-xl'
                }
              `}
              aria-label="חיפוש"
            >
              חיפוש
            </button>

            {/* Search Dropdown */}
            {isSearchDropdownOpen && (
              <div
                ref={dropdownRef}
                className="
                  absolute top-full left-0 right-0 z-50
                  bg-white rounded-b-2xl shadow-xl border-2 border-t-0 border-primary-500
                  max-h-96 overflow-y-auto
                "
                role="listbox"
                aria-label="תוצאות חיפוש ואפשרויות"
              >
                {/* Subtle separator line */}
                <div className="border-t border-gray-100"></div>

                {/* Nearby Option */}
                <div className="p-6 border-b border-gray-100">
                  <button
                    onClick={handleNearbyClick}
                    className="
                      w-full flex items-center gap-4 p-4 rounded-2xl
                      hover:bg-gray-50 transition-colors duration-200
                      text-right hebrew-text min-h-[64px]
                      focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-inset
                    "
                  >
                    <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <div className="flex-1 text-right">
                      <div className="font-semibold text-gray-900 text-base">Nearby</div>
                      <div className="text-sm text-gray-500">מקומות נגישים בקרבתכם</div>
                    </div>
                  </button>
                </div>

                {/* Recent Items Section */}
                {recentlyViewedItems.length > 0 && (
                  <div className="p-6">
                    <h3 className="text-base font-semibold text-gray-900 mb-4 hebrew-text">Recently Viewed</h3>
                    <div className="space-y-2">
                      {recentlyViewedItems.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleRecentItemClick(item)}
                          className="
                            w-full flex items-center gap-4 p-4 rounded-2xl
                            hover:bg-gray-50 transition-colors duration-200
                            text-right hebrew-text min-h-[64px]
                            focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-inset
                          "
                        >
                          <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                            {item.type === 'city' ? (
                              // City icon - building
                              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H3m0 0h2M3 21h2M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                              </svg>
                            ) : item.type === 'restaurant' ? (
                              // Restaurant icon - fork and knife
                              <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M3 3v10c0 1.1.9 2 2 2h1V9.5c0-.3.2-.5.5-.5s.5.2.5.5V15h1V9.5c0-.3.2-.5.5-.5s.5.2.5.5V15h1c1.1 0 2-.9 2-2V3H3zM15 3v4.5c0 .3-.2.5-.5.5S14 7.8 14 7.5V3h-1v4.5c0 .8.7 1.5 1.5 1.5s1.5-.7 1.5-1.5V3h-1zm0 6v8h2V9h-2z"/>
                              </svg>
                            ) : (
                              // Hotel icon - bed
                              <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M4 7c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zM1 12h18v2H1v-2zm2-2h14c1.1 0 2 .9 2 2v4c0 .6-.4 1-1 1H2c-.6 0-1-.4-1-1v-4c0-1.1.9-2 2-2zm0-1V8c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v1H3z"/>
                              </svg>
                            )}
                          </div>
                          <div className="flex-1 text-right">
                            <div className="font-semibold text-gray-900 text-base">{item.name}</div>
                            <div className="text-sm text-gray-500">
                              {item.type === 'city' ? 'עיר' : item.type === 'restaurant' ? 'מסעדה' : 'מלון'}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Empty state when no recent items */}
                {recentlyViewedItems.length === 0 && (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <p className="text-gray-600 hebrew-text text-base font-medium mb-1">התחילו לחפש</p>
                    <p className="text-gray-400 hebrew-text text-sm">מצאו מקומות נגישים בקלות</p>
                  </div>
                )}

              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout
      showLogo={true}
      showCategories={false}
      showBottomNav={false}
      rightActions={[
        {
          icon: (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0zm6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          onClick: () => console.log('Profile clicked'),
          label: 'פרופיל'
        }
      ]}
    >
      <div className="min-h-screen bg-white">
        <Container maxWidth="full" centerContent padding={0}>
          <div className="relative z-10">
            {/* New Hero Section */}
            {renderHeroSection()}

            {/* Typewriter Section Above Testimonials */}
            <div className="py-16 bg-gray-50">
              <div className="max-w-4xl mx-auto px-6 text-center">
                <h2 className="text-4xl font-normal mb-8 hebrew-text text-gray-900">
                  <span>{"אנחנו כאן כדי "}</span>
                  <span className="text-5xl">🤝</span>
                  <span>{" "}</span>
                  <Typewriter
                    text={[
                      "לעזור לכם למצוא מקומות נגישים",
                      "ליצור נוחות במיוחד עבורכם",
                      "להפוך כל מקום לנוח יותר",
                      "לוודא שתרגישו בבית בכל מקום",
                      "לתת לכם ביטחון בכל יציאה"
                    ]}
                    speed={60}
                    deleteSpeed={30}
                    waitTime={2200}
                    className="text-blue-600 font-medium"
                    cursorChar="_"
                  />
                </h2>
              </div>
            </div>


            <div className="h-20"></div>
          </div>
        </Container>

        {/* Location Permission Dialog */}
        <LocationPermissionDialog
          isOpen={showLocationDialog}
          onAllow={handleAllow}
          onLater={handleLater}
          onClose={handleLater}
        />
      </div>
    </AppLayout>
  )
}