import { useMemo } from "react";
import { Button, Combobox, FormGroup } from "manhart-ui";
import { addArtistShopLink } from "../../../services/adminApi";
import AdminFormLayout from "./AdminFormLayout";
import { FormAlert, Label } from "./AdminFormComponents";
import { useAdminData } from "./useAdminData";
import { useAdminForm } from "./useAdminForm";
import styles from "./AdminForm.module.css";

interface LinkFormData {
  artist_id: string;
  shop_id: string;
}

export default function AdminAddArtistShopLink() {
  const {
    artists,
    shops,
    loading: loadingData,
    error: dataError,
  } = useAdminData({
    loadArtists: true,
    loadShops: true,
  });

  const { formData, setFormData, loading, message, handleSubmit } =
    useAdminForm<LinkFormData, Parameters<typeof addArtistShopLink>[0]>({
      initialData: {
        artist_id: "",
        shop_id: "",
      },
      onSubmit: async data => {
        await addArtistShopLink(data);
      },
      transformData: formData => ({
        artist_id: parseInt(formData.artist_id),
        shop_id: parseInt(formData.shop_id),
      }),
      validateData: formData => {
        if (!formData.artist_id || !formData.shop_id) {
          return "Please select both an artist and a shop";
        }
        return null;
      },
      getSuccessMessage: () => "Artist-shop link created successfully!",
    });

  // Type-to-filter pickers: the name is the label, the handle a searchable
  // description (the Combobox matches both).
  const artistOptions = useMemo(
    () =>
      artists.map(artist => ({
        value: String(artist.id),
        label: artist.name,
        description: artist.instagram_handle
          ? `@${artist.instagram_handle}`
          : undefined,
      })),
    [artists]
  );

  const shopOptions = useMemo(
    () =>
      shops.map(shop => ({ value: String(shop.id), label: shop.shop_name })),
    [shops]
  );

  // Use data loading error if present, otherwise use form message
  const displayMessage = dataError || message;

  return (
    <AdminFormLayout title="Link Artist to Shop" loading={loadingData}>
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {displayMessage && (
          <FormAlert tone={displayMessage.type}>
            {displayMessage.text}
          </FormAlert>
        )}
        <FormGroup>
          <Label htmlFor="artist_id" required>
            Artist
          </Label>
          <Combobox
            id="artist_id"
            name="artist_id"
            placeholder="Type to search artists..."
            sheetTitle="Artist"
            options={artistOptions}
            value={formData.artist_id || null}
            onChange={value =>
              setFormData(prev => ({ ...prev, artist_id: value ?? "" }))
            }
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="shop_id" required>
            Shop
          </Label>
          <Combobox
            id="shop_id"
            name="shop_id"
            placeholder="Type to search shops..."
            sheetTitle="Shop"
            options={shopOptions}
            value={formData.shop_id || null}
            onChange={value =>
              setFormData(prev => ({ ...prev, shop_id: value ?? "" }))
            }
          />
        </FormGroup>

        <Button variant="accent" type="submit" loading={loading}>
          Create Link
        </Button>
      </form>
    </AdminFormLayout>
  );
}
