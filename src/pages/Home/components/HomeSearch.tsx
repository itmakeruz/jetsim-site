import { useState, useRef, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { getAllRegions } from "@/hooks/queries";
import { useQuery } from "@tanstack/react-query";
import type { Region } from "@/types/api";
import { filterByUniversalSearch } from "@/lib/searchUtils";
import { useRegionSlugs } from "@/hooks/useRegionSlugs";
import { countryPath } from "@/lib/seo";
import SelectedRegionChip from "./HomeSearch/SelectedRegionChip";
import SearchInput from "./HomeSearch/SearchInput";
import RegionDropdown from "./HomeSearch/RegionDropdown";

const MAX_SELECTIONS = 3;

function HomeSearch() {
  const [inputValue, setInputValue] = useState("");
  const [selectedRegions, setSelectedRegions] = useState<Region[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const slugs = useRegionSlugs();

  // Regionlarni API dan olish (barcha regionlar, qidiruv client-side searchUtils orqali)
  const { data: allRegionsData, isLoading: isLoadingAll } = useQuery({
    queryKey: ["regions", i18n.language],
    queryFn: () => getAllRegions(null, 5000),
  });

  const allRegions = allRegionsData?.data || [];

  // searchUtils orqali qidiruv: kirill/lotin, aliaslar (masalan Dubai → ОАЭ)
  const regions = useMemo(() => {
    const trimmed = inputValue.trim();
    if (!trimmed) return allRegions;
    return filterByUniversalSearch(allRegions, trimmed, (r) => r.name);
  }, [allRegions, inputValue]);

  // Tashqariga bosilganda dropdown yopish
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchRef.current &&
        !searchRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Input o'zgarishini boshqarish
  const handleSearchChange = (value: string) => {
    setInputValue(value);
    if (!isDropdownOpen) {
      setIsDropdownOpen(true);
    }
  };

  // Region tanlash
  const handleSelectRegion = (region: Region) => {
    if (selectedRegions.length >= MAX_SELECTIONS) {
      return;
    }

    if (selectedRegions.some((r) => r.id === region.id)) {
      return;
    }

    setSelectedRegions([...selectedRegions, region]);
    setInputValue("");
    setIsDropdownOpen(false);
  };

  // Region olib tashlash
  const handleRemoveRegion = (regionId: number) => {
    setSelectedRegions(selectedRegions.filter((r) => r.id !== regionId));
  };

  // Input focus
  const handleInputFocus = () => {
    setIsDropdownOpen(true);
  };

  // Regionlarni tanlaganda navigate qilish
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRegions.length > 0) {
      const ids = selectedRegions.map((r) => r.id).join("-");
      const slug = selectedRegions.length === 1 ? slugs.data?.get(selectedRegions[0].id) : undefined;
      // Одна страна — адрес для поиска (/ru/esim-thailand), несколько — обычная страница тарифов
      navigate(slug ? countryPath(i18n.language === "en" ? "en" : "ru", slug) : `/tariffs/ids=${ids}`);
    }
  };

  return (
    <div className="mx-auto w-full md:mt-4 mt-2 max-w-[730px]">
      <div ref={searchRef} className="relative">
        <form
          onSubmit={handleSearchSubmit}
          className="relative rounded-[12px] border border-[#D5E3F5] bg-white shadow-[0_8px_26px_-14px_rgba(16,58,110,0.35)] transition-all duration-200 focus-within:border-main-blue focus-within:shadow-[0_10px_30px_-12px_rgba(25,120,229,0.45)]"
        >
          <div className="flex items-center flex-wrap md:gap-2 gap-1 md:p-2 p-1 md:pr-14 pr-2 md:min-h-[60px] min-h-[50px]">
            {/* Tanlangan regionlar */}
            {selectedRegions.map((region) => (
              <SelectedRegionChip
                key={region.id}
                region={region}
                onRemove={handleRemoveRegion}
              />
            ))}

            {/* Qidiruv input */}
            <SearchInput
              value={inputValue}
              onChange={handleSearchChange}
              onFocus={handleInputFocus}
              selectedCount={selectedRegions.length}
            />
          </div>
        </form>

        {/* Dropdown ro'yxat */}
        {isDropdownOpen && (
          <div
            ref={dropdownRef}
            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-[10px] border border-[#E8EDF2] shadow-lg max-h-[400px] overflow-y-auto overscroll-contain z-50"
          >
            <RegionDropdown
              regions={regions}
              selectedRegions={selectedRegions}
              isLoading={isLoadingAll}
              onSelectRegion={handleSelectRegion}
              maxSelections={MAX_SELECTIONS}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default HomeSearch;
