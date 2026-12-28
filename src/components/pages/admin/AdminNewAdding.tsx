import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Alert,
  Button,
  Combobox,
  FormGroup,
  Input,
  Select,
  type ComboboxOption,
} from "manhart-ui";
import {
  addArtist,
  addCountry,
  addCity,
  fetchCountries,
} from "../../../services/adminApi";
import AdminFormLayout from "./AdminFormLayout";
import { CheckboxField, FormAlert, Label } from "./AdminFormComponents";
import { useAdminData } from "./useAdminData";
import { getCityDisplayName, getStateDisplayName } from "./adminUtils";
import styles from "./AdminForm.module.css";

// Combobox value for "the typed city doesn't exist yet — add it".
const NEW_CITY = "__new_city__";

const CLEARED_CITY = {
  city_id: "",
  city_search: "",
  new_city_name: "",
  new_city_state_id: "",
  new_city_country_id: "",
  new_city_country_name: "",
  new_city_country_code: "",
  add_new_country: false,
};

interface NewAddingFormData {
  // City section (can be existing or new)
  city_id: string;
  city_search: string;
  new_city_name: string;
  new_city_state_id: string;
  new_city_country_id: string;
  new_city_country_name: string;
  new_city_country_code: string;
  add_new_country: boolean;

  // Artist section
  artist_name: string;
  artist_instagram_handle: string;
  artist_gender: string;
  artist_url: string;
  artist_contact: string;
  artist_shop_id: string;
  artist_is_traveling: boolean;
}

export default function AdminNewAdding() {
  const {
    cities,
    states,
    shops,
    genders,
    loading: loadingData,
    error: dataError,
    refetch,
  } = useAdminData({
    loadCities: true,
    loadStates: true,
    loadShops: true,
    loadGenders: true,
  });

  const [countries, setCountries] = useState<
    { id: number; country_name: string }[]
  >([]);
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [countriesError, setCountriesError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [formData, setFormData] = useState<NewAddingFormData>({
    city_id: "",
    city_search: "",
    new_city_name: "",
    new_city_state_id: "",
    new_city_country_id: "",
    new_city_country_name: "",
    new_city_country_code: "",
    add_new_country: false,
    artist_name: "",
    artist_instagram_handle: "",
    artist_gender: "",
    artist_url: "",
    artist_contact: "",
    artist_shop_id: "",
    artist_is_traveling: false,
  });

  // Load countries (non-blocking - form works without it)
  useEffect(() => {
    const loadCountries = async () => {
      try {
        const countriesData = await fetchCountries();
        setCountries(countriesData);
        setCountriesError(null);
      } catch (error) {
        console.error("Failed to load countries:", error);
        setCountriesError("Failed to load countries list");
      } finally {
        setLoadingCountries(false);
      }
    };
    loadCountries();
  }, []);

  // City picker suggestions: the Combobox debounces typing and calls this with
  // the query; return the top 10 matches on city, state or country name.
  const searchCities = useCallback(
    async (query: string): Promise<ComboboxOption[]> => {
      const searchLower = query.toLowerCase();
      return cities
        .filter(
          city =>
            city.city_name.toLowerCase().includes(searchLower) ||
            (city.state_name &&
              city.state_name.toLowerCase().includes(searchLower)) ||
            (city.country_name &&
              city.country_name.toLowerCase().includes(searchLower))
        )
        .slice(0, 10)
        .map(city => ({
          value: String(city.id),
          label: getCityDisplayName(city),
        }));
    },
    [cities]
  );

  const isAddingNewCity = formData.new_city_name !== "";

  // The picked city (or the pending new one) is the only option the Combobox
  // needs up front; search results supply the rest.
  const cityValue = formData.city_id || (isAddingNewCity ? NEW_CITY : null);
  const cityOptions: ComboboxOption[] = cityValue
    ? [{ value: cityValue, label: formData.city_search }]
    : [];

  // Filter states by selected country (for new city)
  // If states failed to load, return empty array (user can still add city without state)
  const filteredStates = useMemo(() => {
    if (states.length === 0) return [];
    if (!formData.new_city_country_id || formData.add_new_country)
      return states;
    const countryId = parseInt(formData.new_city_country_id);
    return states.filter(state => state.country_id === countryId);
  }, [states, formData.new_city_country_id, formData.add_new_country]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
      // Switching how the country is given invalidates the picked state
      ...(name === "add_new_country" && { new_city_state_id: "" }),
    }));
  };

  // Picking an existing city (or clearing the picker) resets the new-city
  // fields. NEW_CITY is committed by handleCreateCity, which already set them.
  const handleCityChange = (value: string | null) => {
    if (value === NEW_CITY) return;
    const city = value ? cities.find(c => String(c.id) === value) : undefined;
    setFormData(prev => ({
      ...prev,
      ...CLEARED_CITY,
      ...(city && {
        city_id: String(city.id),
        city_search: getCityDisplayName(city),
      }),
    }));
  };

  const handleCreateCity = (query: string): ComboboxOption => {
    setFormData(prev => ({
      ...prev,
      ...CLEARED_CITY,
      city_search: query,
      new_city_name: query,
    }));
    return { value: NEW_CITY, label: query };
  };

  const setField =
    (name: "new_city_state_id" | "artist_gender" | "artist_shop_id") =>
    (value: string) =>
      setFormData(prev => ({ ...prev, [name]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      let cityId: number | undefined;
      let cityName: string | undefined;
      let stateId: number | undefined;
      let stateName: string | undefined;
      let countryId: number | undefined;
      let countryName: string | undefined;

      // Step 1: Add country if new (for new city)
      if (
        isAddingNewCity &&
        formData.add_new_country &&
        formData.new_city_country_name
      ) {
        const newCountryId = await addCountry({
          country_name: formData.new_city_country_name,
          country_code: formData.new_city_country_code || undefined,
        });
        countryId = newCountryId;
        countryName = formData.new_city_country_name;
        // Refresh countries list
        const countriesData = await fetchCountries();
        setCountries(countriesData);
      } else if (isAddingNewCity && formData.new_city_country_id) {
        countryId = parseInt(formData.new_city_country_id);
        const country = countries.find(c => c.id === countryId);
        countryName = country?.country_name;
      }

      // Step 2: Get state info if selected (for new city)
      if (isAddingNewCity && formData.new_city_state_id) {
        stateId = parseInt(formData.new_city_state_id);
        const state = states.find(s => s.id === stateId);
        stateName = state?.state_name;
      }

      // Step 3: Add city if new or use existing
      if (isAddingNewCity) {
        const cityNameToAdd = formData.new_city_name.trim();
        if (!cityNameToAdd) {
          throw new Error("City name is required");
        }
        const newCityId = await addCity({
          city_name: cityNameToAdd,
          state_id: stateId || null,
        });
        cityId = newCityId;
        cityName = cityNameToAdd;
        // Refresh cities list
        await refetch();
      } else if (formData.city_id) {
        cityId = parseInt(formData.city_id);
        const city = cities.find(c => c.id === cityId);
        cityName = city?.city_name;
        stateName = city?.state_name || undefined;
        countryName = city?.country_name || undefined;
      } else {
        throw new Error("Please select a city or add a new one");
      }

      // Step 4: Add artist (required)
      if (!formData.artist_name) {
        throw new Error("Artist name is required");
      }

      if (!cityId && !cityName) {
        throw new Error("City is required");
      }

      const artistId = await addArtist({
        name: formData.artist_name,
        instagram_handle: formData.artist_instagram_handle || undefined,
        gender_id: formData.artist_gender
          ? parseInt(formData.artist_gender, 10)
          : undefined,
        url: formData.artist_url || undefined,
        contact: formData.artist_contact || undefined,
        city_id: cityId,
        city_name: cityName,
        state_name: stateName,
        country_name: countryName,
        shop_id: formData.artist_shop_id
          ? parseInt(formData.artist_shop_id)
          : undefined,
        is_traveling: formData.artist_is_traveling || undefined,
      });

      // Refresh all data
      await refetch();

      setMessage({
        type: "success",
        text: `Successfully added artist "${formData.artist_name}"${cityName ? ` in ${cityName}` : ""}${countryName ? `, ${countryName}` : ""}! (ID: ${artistId})`,
      });

      // Reset form
      setFormData({
        ...CLEARED_CITY,
        artist_name: "",
        artist_instagram_handle: "",
        artist_gender: "",
        artist_url: "",
        artist_contact: "",
        artist_shop_id: "",
        artist_is_traveling: false,
      });

      // Auto-dismiss success message
      setTimeout(() => setMessage(null), 5000);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          (error instanceof Error && error.message) ||
          "Failed to add items. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const displayMessage = dataError || message;

  // Don't block form loading if data fails - allow manual entry
  const isLoading = loadingData && !dataError;

  return (
    <AdminFormLayout title="New Adding" loading={isLoading}>
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {displayMessage && (
          <FormAlert
            tone={displayMessage.type}
            onRetry={dataError ? refetch : undefined}
            retryLoading={loadingData}
          >
            {displayMessage.text}
          </FormAlert>
        )}

        {(dataError || countriesError) && (
          <Alert
            tone="warning"
            title="Some data failed to load."
            style={{ marginBottom: "var(--space-4)" }}
          >
            You can still add everything manually:
            <ul className={styles.alertList}>
              {dataError && (
                <li>Type a city name and pick “Create …” to add it</li>
              )}
              {countriesError && (
                <li>Check “Add new country” to add a country</li>
              )}
            </ul>
          </Alert>
        )}

        {/* City Section */}
        <FormGroup>
          <Label htmlFor="city_search" required>
            City
          </Label>
          <Combobox
            id="city_search"
            placeholder="Search for a city"
            sheetTitle="City"
            options={cityOptions}
            value={cityValue}
            onChange={handleCityChange}
            onSearch={searchCities}
            onCreate={handleCreateCity}
            emptyText="Type to search cities"
          />
        </FormGroup>

        {/* New City Fields (shown when typing a city that doesn't exist) */}
        {isAddingNewCity && (
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>
              Add New City: {formData.city_search}
            </h3>

            <FormGroup>
              <Label htmlFor="new_city_name">City Name (edit if needed)</Label>
              <Input
                type="text"
                id="new_city_name"
                name="new_city_name"
                value={formData.new_city_name || formData.city_search}
                onChange={handleChange}
                placeholder="City name"
              />
            </FormGroup>

            <FormGroup>
              <Label htmlFor="new_city_state_id">
                State/Province (optional)
              </Label>
              <Select
                id="new_city_state_id"
                name="new_city_state_id"
                value={formData.new_city_state_id}
                onChange={setField("new_city_state_id")}
                options={[
                  { value: "", label: "No state/province" },
                  ...filteredStates.map(state => ({
                    value: String(state.id),
                    label: getStateDisplayName(state),
                  })),
                ]}
              />
            </FormGroup>

            <CheckboxField
              id="add_new_country"
              name="add_new_country"
              label="Add new country"
              checked={formData.add_new_country}
              onChange={handleChange}
            />

            {formData.add_new_country ? (
              <>
                <FormGroup>
                  <Label htmlFor="new_city_country_name" required>
                    Country Name
                  </Label>
                  <Input
                    type="text"
                    id="new_city_country_name"
                    name="new_city_country_name"
                    value={formData.new_city_country_name}
                    onChange={handleChange}
                    placeholder="Country name"
                  />
                </FormGroup>
                <FormGroup>
                  <Label htmlFor="new_city_country_code">Country Code</Label>
                  <Input
                    type="text"
                    id="new_city_country_code"
                    name="new_city_country_code"
                    value={formData.new_city_country_code}
                    onChange={handleChange}
                    placeholder="e.g., US, CA, GB"
                    maxLength={3}
                  />
                </FormGroup>
              </>
            ) : (
              <FormGroup
                hint={
                  countries.length === 0 && !loadingCountries
                    ? "Countries list unavailable. Check “Add new country” to add one."
                    : undefined
                }
              >
                <Label htmlFor="new_city_country_id">Country (optional)</Label>
                <Select
                  id="new_city_country_id"
                  name="new_city_country_id"
                  value={formData.new_city_country_id}
                  onChange={new_city_country_id =>
                    setFormData(prev => ({
                      ...prev,
                      new_city_country_id,
                      // A different country invalidates the picked state
                      new_city_state_id: "",
                    }))
                  }
                  disabled={loadingCountries}
                  options={[
                    { value: "", label: "No country selected" },
                    ...countries.map(country => ({
                      value: String(country.id),
                      label: country.country_name,
                    })),
                  ]}
                />
              </FormGroup>
            )}
          </div>
        )}

        {/* Artist Section */}
        <FormGroup>
          <Label htmlFor="artist_name" required>
            Artist Name
          </Label>
          <Input
            type="text"
            id="artist_name"
            name="artist_name"
            value={formData.artist_name}
            onChange={handleChange}
            placeholder="Artist name"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="artist_instagram_handle">Instagram Handle</Label>
          <Input
            type="text"
            id="artist_instagram_handle"
            name="artist_instagram_handle"
            value={formData.artist_instagram_handle}
            onChange={handleChange}
            placeholder="@username or username"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="artist_gender">Gender</Label>
          <Select
            id="artist_gender"
            name="artist_gender"
            value={formData.artist_gender}
            onChange={setField("artist_gender")}
            options={[
              { value: "", label: "Not specified" },
              ...genders.map(g => ({ value: String(g.id), label: g.label })),
            ]}
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="artist_url">URL</Label>
          <Input
            type="url"
            id="artist_url"
            name="artist_url"
            value={formData.artist_url}
            onChange={handleChange}
            placeholder="https://example.com"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="artist_contact">Contact</Label>
          <Input
            type="text"
            id="artist_contact"
            name="artist_contact"
            value={formData.artist_contact}
            onChange={handleChange}
            placeholder="Email or phone number"
          />
        </FormGroup>

        <FormGroup
          hint={
            shops.length === 0 && dataError
              ? "Shops list unavailable"
              : undefined
          }
        >
          <Label htmlFor="artist_shop_id">Shop (optional)</Label>
          <Select
            id="artist_shop_id"
            name="artist_shop_id"
            value={formData.artist_shop_id}
            onChange={setField("artist_shop_id")}
            options={[
              { value: "", label: "No shop" },
              ...shops.map(shop => ({
                value: String(shop.id),
                label: shop.shop_name,
              })),
            ]}
          />
        </FormGroup>

        <CheckboxField
          id="artist_is_traveling"
          name="artist_is_traveling"
          label="Traveling Artist"
          checked={formData.artist_is_traveling}
          onChange={handleChange}
        />

        <Button variant="accent" type="submit" loading={loading}>
          Add Artist
        </Button>
      </form>
    </AdminFormLayout>
  );
}
