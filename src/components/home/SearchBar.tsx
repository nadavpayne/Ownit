import { Select, Label } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { PRICE_RANGES } from "@/lib/priceRanges";

type CategoryGroupWithCategories = {
  id: string;
  name: string;
  categories: { id: string; name: string }[];
};

export function SearchBar({
  cities,
  categoryGroups,
}: {
  cities: { id: string; name: string }[];
  categoryGroups: CategoryGroupWithCategories[];
}) {
  return (
    <form
      action="/businesses"
      method="get"
      className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-xl md:grid-cols-4 md:gap-2 md:p-3"
    >
      <div>
        <Label htmlFor="cityId">עיר</Label>
        <Select id="cityId" name="cityId" defaultValue="">
          <option value="">כל הערים</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="categoryId">תחום</Label>
        <Select id="categoryId" name="categoryId" defaultValue="">
          <option value="">כל התחומים</option>
          {categoryGroups.map((group) => (
            <optgroup key={group.id} label={group.name}>
              {group.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      <div>
        <Label htmlFor="priceRange">טווח מחירים</Label>
        <Select id="priceRange" name="priceRange" defaultValue="">
          <option value="">כל הטווחים</option>
          {PRICE_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-end">
        <Button type="submit" className="w-full">
          חיפוש
        </Button>
      </div>
    </form>
  );
}
