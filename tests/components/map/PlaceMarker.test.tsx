/**
 * PlaceMarker Component Tests
 * Tests for color-blind safe accessibility markers
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { PlaceMarker } from '@/components/map/PlaceMarker';
import { AccessibilityStatus, TrustBadge, type Place } from '@/lib/types/place';

// Mock place data for testing
const mockPlace: Place = {
  id: 'test-place-id',
  name: 'בית קפה נגיש',
  address: 'רחוב הרצל 123, תל אביב',
  location: { lat: 32.0853, lng: 34.7818 },
  current_accessibility_status: AccessibilityStatus.ACCESSIBLE,
  confidence_score: 0.85,
  updated_at: '2023-12-01T10:00:00Z',
  category: {
    id: 'category-id',
    name_he: 'בית קפה',
    name_en: 'Cafe',
    icon: 'coffee',
    color: '#8B4513',
  },
};

describe('PlaceMarker', () => {
  it('renders accessible marker correctly', () => {
    const onMarkerClick = vi.fn();

    render(
      <PlaceMarker
        place={mockPlace}
        onMarkerClick={onMarkerClick}
      />
    );

    const marker = screen.getByRole('button');
    expect(marker).toBeInTheDocument();
    expect(marker).toHaveAttribute('aria-label', expect.stringContaining('נגיש במלואו'));
  });

  it('calls onMarkerClick when clicked', () => {
    const onMarkerClick = vi.fn();

    render(
      <PlaceMarker
        place={mockPlace}
        onMarkerClick={onMarkerClick}
      />
    );

    const marker = screen.getByRole('button');
    fireEvent.click(marker);

    expect(onMarkerClick).toHaveBeenCalledWith(mockPlace);
  });

  it('applies correct CSS classes for accessibility status', () => {
    render(
      <PlaceMarker
        place={mockPlace}
        accessibility={AccessibilityStatus.ACCESSIBLE}
      />
    );

    const marker = screen.getByRole('button');
    expect(marker).toHaveClass('bg-[#008080]'); // Trustworthy Teal
    expect(marker).toHaveClass('rounded-full'); // Circle shape
  });

  it('shows confidence score when enabled', () => {
    render(
      <PlaceMarker
        place={mockPlace}
        showConfidence={true}
      />
    );

    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  it('shows distance when enabled', () => {
    const placeWithDistance = { ...mockPlace, distance: 250 };

    render(
      <PlaceMarker
        place={placeWithDistance}
        showDistance={true}
      />
    );

    expect(screen.getByText('250מ')).toBeInTheDocument();
  });

  it('applies selected state correctly', () => {
    render(
      <PlaceMarker
        place={mockPlace}
        isSelected={true}
      />
    );

    const marker = screen.getByRole('button');
    expect(marker).toHaveAttribute('aria-pressed', 'true');
    expect(marker).toHaveClass('ring-4', 'ring-blue-500');
  });

  it('shows loading state correctly', () => {
    render(
      <PlaceMarker
        place={mockPlace}
        isLoading={true}
      />
    );

    const marker = screen.getByRole('button');
    expect(marker).toBeDisabled();
    expect(marker).toHaveClass('opacity-50', 'animate-pulse');
  });

  describe('Accessibility Status Variations', () => {
    it('renders partial accessibility correctly', () => {
      const partialPlace = {
        ...mockPlace,
        current_accessibility_status: AccessibilityStatus.PARTIAL,
      };

      render(<PlaceMarker place={partialPlace} />);

      const marker = screen.getByRole('button');
      expect(marker).toHaveClass('bg-[#FF7F50]'); // Cautionary Orange
      expect(marker).toHaveClass('clip-triangle'); // Triangle shape
    });

    it('renders not accessible correctly', () => {
      const notAccessiblePlace = {
        ...mockPlace,
        current_accessibility_status: AccessibilityStatus.NOT_ACCESSIBLE,
      };

      render(<PlaceMarker place={notAccessiblePlace} />);

      const marker = screen.getByRole('button');
      expect(marker).toHaveClass('bg-[#CD5C5C]'); // Alerting Red
      expect(marker).toHaveClass('rounded-none'); // Square shape
    });
  });

  describe('RTL Support', () => {
    it('applies RTL classes when enabled', () => {
      render(
        <PlaceMarker
          place={mockPlace}
          isRTL={true}
        />
      );

      const marker = screen.getByRole('button');
      expect(marker).toHaveClass('rtl:transform', 'rtl:scale-x-[-1]');
    });
  });

  describe('Size Variations', () => {
    it('renders small size correctly', () => {
      render(
        <PlaceMarker
          place={mockPlace}
          size="small"
        />
      );

      const marker = screen.getByRole('button');
      expect(marker).toHaveClass('w-8', 'h-8');
    });

    it('renders large size correctly', () => {
      render(
        <PlaceMarker
          place={mockPlace}
          size="large"
        />
      );

      const marker = screen.getByRole('button');
      expect(marker).toHaveClass('w-16', 'h-16');
    });
  });

  describe('Trust Badges', () => {
    it('shows verified badge for verified trust', () => {
      render(
        <PlaceMarker
          place={mockPlace}
          trust={TrustBadge.VERIFIED}
        />
      );

      // Check for verified badge presence
      const badge = screen.getByLabelText('מאומת רשמית');
      expect(badge).toBeInTheDocument();
    });

    it('does not show badge for community trust', () => {
      render(
        <PlaceMarker
          place={mockPlace}
          trust={TrustBadge.COMMUNITY}
        />
      );

      // Community trust doesn't show a badge
      expect(screen.queryByLabelText('מאומת רשמית')).not.toBeInTheDocument();
    });
  });
});