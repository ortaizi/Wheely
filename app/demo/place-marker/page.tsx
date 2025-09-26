/**
 * PlaceMarker Component Demo Page
 * Showcases color-blind safe accessibility markers
 */

'use client';

import React, { useState } from 'react';
import { PlaceMarker, PlaceMarkerCluster } from '@/components/map/PlaceMarker';
import { AccessibilityStatus, TrustBadge, type Place } from '@/lib/types/place';

// Mock place data for demo
const demoPlaces: Place[] = [
  {
    id: '1',
    name: 'בית קפה נגיש',
    address: 'רחוב הרצל 123, תל אביב',
    location: { lat: 32.0853, lng: 34.7818 },
    current_accessibility_status: AccessibilityStatus.ACCESSIBLE,
    confidence_score: 0.95,
    updated_at: '2023-12-01T10:00:00Z',
    distance: 150,
    category: {
      id: 'cafe',
      name_he: 'בית קפה',
      name_en: 'Cafe',
      icon: 'coffee',
      color: '#8B4513',
    },
  },
  {
    id: '2',
    name: 'בית חולים שיבא',
    address: 'דרך שמעון פרס 2, רמת גן',
    location: { lat: 32.0606, lng: 34.8077 },
    current_accessibility_status: AccessibilityStatus.PARTIAL,
    confidence_score: 0.75,
    updated_at: '2023-12-01T09:30:00Z',
    distance: 2400,
    category: {
      id: 'hospital',
      name_he: 'בית חולים',
      name_en: 'Hospital',
      icon: 'hospital',
      color: '#FF4444',
    },
  },
  {
    id: '3',
    name: 'ספרייה עירונית',
    address: 'רחוב בן יהודה 55, תל אביב',
    location: { lat: 32.0770, lng: 34.7767 },
    current_accessibility_status: AccessibilityStatus.NOT_ACCESSIBLE,
    confidence_score: 0.30,
    updated_at: '2023-12-01T08:00:00Z',
    distance: 800,
    category: {
      id: 'library',
      name_he: 'ספרייה',
      name_en: 'Library',
      icon: 'book',
      color: '#4169E1',
    },
  },
];

export default function PlaceMarkerDemoPage() {
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [isRTL, setIsRTL] = useState(true);
  const [showConfidence, setShowConfidence] = useState(true);
  const [showDistance, setShowDistance] = useState(true);

  return (
    <div className={`min-h-screen bg-gray-100 p-8 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4 hebrew-text">
            {isRTL ? 'דמו: סמני נגישות במפה' : 'PlaceMarker Component Demo'}
          </h1>
          <p className="text-gray-600 mb-6 hebrew-text">
            {isRTL
              ? 'סמנים בטוחים לעיוורי צבעים עם שילוב צבע + צורה + אייקון'
              : 'Color-blind safe markers with color + shape + icon combinations'
            }
          </p>

          {/* Demo Controls */}
          <div className="flex flex-wrap gap-4 mb-8 p-4 bg-white rounded-lg shadow">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={isRTL}
                onChange={(e) => setIsRTL(e.target.checked)}
              />
              <span>{isRTL ? 'RTL (עברית)' : 'RTL Mode'}</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showConfidence}
                onChange={(e) => setShowConfidence(e.target.checked)}
              />
              <span>{isRTL ? 'ציון אמינות' : 'Confidence Score'}</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={showDistance}
                onChange={(e) => setShowDistance(e.target.checked)}
              />
              <span>{isRTL ? 'מרחק' : 'Distance'}</span>
            </label>
          </div>
        </header>

        {/* Accessibility Status Examples */}
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          <div className="bg-white rounded-lg p-6 shadow">
            <h2 className="text-xl font-semibold mb-4 text-[#008080] hebrew-text">
              {isRTL ? 'נגיש במלואו' : 'Fully Accessible'}
            </h2>
            <div className="flex flex-col items-center gap-4">
              <PlaceMarker
                place={demoPlaces[0]}
                size="large"
                trust={TrustBadge.VERIFIED}
                showConfidence={showConfidence}
                showDistance={showDistance}
                isSelected={selectedPlace?.id === demoPlaces[0].id}
                isRTL={isRTL}
                onMarkerClick={(place) => setSelectedPlace(selectedPlace?.id === place.id ? null : place)}
              />
              <div className="text-center text-sm text-gray-600 hebrew-text">
                <p>{isRTL ? 'תל כהה מעוגל' : 'Teal Circle'}</p>
                <p>{isRTL ? 'אייקון כיסא גלגלים שלם' : 'Full Wheelchair Icon'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow">
            <h2 className="text-xl font-semibold mb-4 text-[#FF7F50] hebrew-text">
              {isRTL ? 'נגיש חלקית' : 'Partially Accessible'}
            </h2>
            <div className="flex flex-col items-center gap-4">
              <PlaceMarker
                place={demoPlaces[1]}
                size="large"
                trust={TrustBadge.COMMUNITY}
                showConfidence={showConfidence}
                showDistance={showDistance}
                isSelected={selectedPlace?.id === demoPlaces[1].id}
                isRTL={isRTL}
                onMarkerClick={(place) => setSelectedPlace(selectedPlace?.id === place.id ? null : place)}
              />
              <div className="text-center text-sm text-gray-600 hebrew-text">
                <p>{isRTL ? 'כתום משולש' : 'Orange Triangle'}</p>
                <p>{isRTL ? 'אייקון כיסא גלגלים שבור' : 'Broken Wheelchair Icon'}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow">
            <h2 className="text-xl font-semibold mb-4 text-[#CD5C5C] hebrew-text">
              {isRTL ? 'לא נגיש' : 'Not Accessible'}
            </h2>
            <div className="flex flex-col items-center gap-4">
              <PlaceMarker
                place={demoPlaces[2]}
                size="large"
                trust={TrustBadge.COMMUNITY}
                showConfidence={showConfidence}
                showDistance={showDistance}
                isSelected={selectedPlace?.id === demoPlaces[2].id}
                isRTL={isRTL}
                onMarkerClick={(place) => setSelectedPlace(selectedPlace?.id === place.id ? null : place)}
              />
              <div className="text-center text-sm text-gray-600 hebrew-text">
                <p>{isRTL ? 'אדום מרובע' : 'Red Square'}</p>
                <p>{isRTL ? 'אייקון X' : 'X Icon'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Size Variations */}
        <div className="bg-white rounded-lg p-6 shadow mb-8">
          <h2 className="text-xl font-semibold mb-4 hebrew-text">
            {isRTL ? 'גדלים שונים' : 'Size Variations'}
          </h2>
          <div className="flex items-center justify-center gap-8">
            <div className="text-center">
              <PlaceMarker place={demoPlaces[0]} size="small" isRTL={isRTL} />
              <p className="text-sm text-gray-600 mt-2">{isRTL ? 'קטן' : 'Small'}</p>
            </div>
            <div className="text-center">
              <PlaceMarker place={demoPlaces[0]} size="medium" isRTL={isRTL} />
              <p className="text-sm text-gray-600 mt-2">{isRTL ? 'בינוני' : 'Medium'}</p>
            </div>
            <div className="text-center">
              <PlaceMarker place={demoPlaces[0]} size="large" isRTL={isRTL} />
              <p className="text-sm text-gray-600 mt-2">{isRTL ? 'גדול' : 'Large'}</p>
            </div>
          </div>
        </div>

        {/* Trust Badges Demo */}
        <div className="bg-white rounded-lg p-6 shadow mb-8">
          <h2 className="text-xl font-semibold mb-4 hebrew-text">
            {isRTL ? 'תגיות אמינות' : 'Trust Badges'}
          </h2>
          <div className="flex items-center justify-center gap-8">
            <div className="text-center">
              <PlaceMarker place={demoPlaces[0]} trust={TrustBadge.COMMUNITY} isRTL={isRTL} />
              <p className="text-sm text-gray-600 mt-2">{isRTL ? 'דיווח קהילתי' : 'Community Report'}</p>
            </div>
            <div className="text-center">
              <PlaceMarker place={demoPlaces[0]} trust={TrustBadge.VERIFIED} isRTL={isRTL} />
              <p className="text-sm text-gray-600 mt-2">{isRTL ? 'מאומת רשמית' : 'Officially Verified'}</p>
            </div>
          </div>
        </div>

        {/* Cluster Example */}
        <div className="bg-white rounded-lg p-6 shadow mb-8">
          <h2 className="text-xl font-semibold mb-4 hebrew-text">
            {isRTL ? 'קיבוץ סמנים' : 'Marker Clusters'}
          </h2>
          <div className="flex items-center justify-center gap-8">
            <PlaceMarkerCluster
              count={15}
              accessibilityBreakdown={{
                [AccessibilityStatus.ACCESSIBLE]: 10,
                [AccessibilityStatus.PARTIAL]: 3,
                [AccessibilityStatus.NOT_ACCESSIBLE]: 2,
              }}
              isRTL={isRTL}
            />
          </div>
        </div>

        {/* Selected Place Details */}
        {selectedPlace && (
          <div className="bg-white rounded-lg p-6 shadow">
            <h2 className="text-xl font-semibold mb-4 hebrew-text">
              {isRTL ? 'פרטי המקום הנבחר' : 'Selected Place Details'}
            </h2>
            <div className="text-start hebrew-text">
              <p><strong>{isRTL ? 'שם:' : 'Name:'}</strong> {selectedPlace.name}</p>
              <p><strong>{isRTL ? 'כתובת:' : 'Address:'}</strong> {selectedPlace.address}</p>
              <p><strong>{isRTL ? 'סטטוס נגישות:' : 'Accessibility:'}</strong> {selectedPlace.current_accessibility_status}</p>
              <p><strong>{isRTL ? 'ציון אמינות:' : 'Confidence:'}</strong> {Math.round(selectedPlace.confidence_score * 100)}%</p>
              {selectedPlace.distance && (
                <p><strong>{isRTL ? 'מרחק:' : 'Distance:'}</strong> {selectedPlace.distance < 1000 ? `${selectedPlace.distance}מ` : `${(selectedPlace.distance / 1000).toFixed(1)}ק"מ`}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}