import { Button, FormGroup, Input, Select } from "manhart-ui";
import { addArtist } from "../../../services/adminApi";
import AdminFormLayout from "./AdminFormLayout";
import { CheckboxField, FormAlert, Label } from "./AdminFormComponents";
import { useAdminData } from "./useAdminData";
import { useAdminForm } from "./useAdminForm";
import { getCityDisplayName } from "./adminUtils";
import styles from "./AdminForm.module.css";

interface ArtistFormData {
  name: string;
  instagram_handle: string;
  gender: string;
  url: string;
  contact: string;
  city_id: string;
  shop_id: string;
  is_traveling: boolean;
}

export default function AdminAddArtist() {
  const {
    cities,
    shops,
    genders,
    loading: loadingData,
    error: dataError,
    refetch,
  } = useAdminData({
    loadCities: true,
    loadShops: true,
    loadGenders: true,
  });

  const {
    formData,
    setFormData,
    loading,
    message,
    handleChange,
    handleSubmit,
  } = useAdminForm<ArtistFormData, Parameters<typeof addArtist>[0]>({
    initialData: {
      name: "",
      instagram_handle: "",
      gender: "",
      url: "",
      contact: "",
      city_id: "",
      shop_id: "",
      is_traveling: false,
    },
    onSubmit: async data => {
      return await addArtist(data);
    },
    transformData: formData => ({
      name: formData.name,
      instagram_handle: formData.instagram_handle || undefined,
      gender_id: formData.gender ? parseInt(formData.gender, 10) : undefined,
      url: formData.url || undefined,
      contact: formData.contact || undefined,
      city_id: parseInt(formData.city_id),
      shop_id: formData.shop_id ? parseInt(formData.shop_id) : undefined,
      is_traveling: formData.is_traveling || undefined,
    }),
    validateData: formData => {
      if (!formData.name || !formData.city_id) {
        return "Please fill in all required fields";
      }
      return null;
    },
    getSuccessMessage: (formData, artistId) =>
      `Artist "${formData.name}" added successfully! (ID: ${artistId})`,
    onSuccess: async () => {
      // Refresh cities and shops to include any new items
      await refetch();
    },
    autoDismissSuccess: true,
  });

  const setField =
    (name: "gender" | "city_id" | "shop_id") => (value: string) =>
      setFormData(prev => ({ ...prev, [name]: value }));

  // Use data loading error if present, otherwise use form message
  const displayMessage = dataError || message;

  return (
    <AdminFormLayout title="Add Artist" loading={loadingData}>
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
        <FormGroup>
          <Label htmlFor="name" required>
            Name
          </Label>
          <Input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Artist name"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="instagram_handle">Instagram Handle</Label>
          <Input
            type="text"
            id="instagram_handle"
            name="instagram_handle"
            value={formData.instagram_handle}
            onChange={handleChange}
            placeholder="@username or username"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="gender">Gender</Label>
          <Select
            id="gender"
            name="gender"
            value={formData.gender}
            onChange={setField("gender")}
            options={[
              { value: "", label: "Not specified" },
              ...genders.map(g => ({ value: String(g.id), label: g.label })),
            ]}
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="url">URL</Label>
          <Input
            type="url"
            id="url"
            name="url"
            value={formData.url}
            onChange={handleChange}
            placeholder="https://example.com"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="contact">Contact</Label>
          <Input
            type="text"
            id="contact"
            name="contact"
            value={formData.contact}
            onChange={handleChange}
            placeholder="Email or phone number"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="city_id" required>
            City
          </Label>
          <Select
            id="city_id"
            name="city_id"
            value={formData.city_id}
            onChange={setField("city_id")}
            placeholder="Select a city"
            options={cities.map(city => ({
              value: String(city.id),
              label: getCityDisplayName(city),
            }))}
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="shop_id">Shop (optional)</Label>
          <Select
            id="shop_id"
            name="shop_id"
            value={formData.shop_id}
            onChange={setField("shop_id")}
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
          id="is_traveling"
          name="is_traveling"
          label="Traveling Artist"
          checked={formData.is_traveling}
          onChange={e =>
            setFormData(prev => ({ ...prev, is_traveling: e.target.checked }))
          }
        />

        <Button variant="accent" type="submit" loading={loading}>
          Add Artist
        </Button>
      </form>
    </AdminFormLayout>
  );
}
