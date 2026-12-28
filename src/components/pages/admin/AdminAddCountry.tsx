import { Button, FormGroup, Input, Select } from "manhart-ui";
import { addCountry } from "../../../services/adminApi";
import { CONTINENT_OPTIONS } from "../../../types/entities";
import AdminFormLayout from "./AdminFormLayout";
import { FormAlert, Label } from "./AdminFormComponents";
import { useAdminForm } from "./useAdminForm";
import styles from "./AdminForm.module.css";

interface CountryFormData {
  country_name: string;
  country_code: string;
  continent: string;
}

export default function AdminAddCountry() {
  const {
    formData,
    setFormData,
    loading,
    message,
    handleChange,
    handleSubmit,
  } = useAdminForm<CountryFormData, Parameters<typeof addCountry>[0]>({
    initialData: {
      country_name: "",
      country_code: "",
      continent: "",
    },
    onSubmit: async data => {
      return await addCountry(data);
    },
    transformData: formData => ({
      country_name: formData.country_name,
      country_code: formData.country_code || undefined,
      continent: formData.continent || undefined,
    }),
    validateData: formData => {
      if (!formData.country_name) {
        return "Please enter a country name";
      }
      return null;
    },
    getSuccessMessage: (formData, countryId) =>
      `Country "${formData.country_name}" added successfully! (ID: ${countryId})`,
    autoDismissSuccess: true,
  });

  return (
    <AdminFormLayout title="Add Country">
      <form onSubmit={handleSubmit} className={styles.form} noValidate>
        {message && <FormAlert tone={message.type}>{message.text}</FormAlert>}
        <FormGroup>
          <Label htmlFor="country_name" required>
            Country Name
          </Label>
          <Input
            type="text"
            id="country_name"
            name="country_name"
            value={formData.country_name}
            onChange={handleChange}
            placeholder="Country name"
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="country_code">Country Code</Label>
          <Input
            type="text"
            id="country_code"
            name="country_code"
            value={formData.country_code}
            onChange={handleChange}
            placeholder="e.g., US, CA, GB"
            maxLength={3}
          />
        </FormGroup>

        <FormGroup>
          <Label htmlFor="continent">Continent</Label>
          <Select
            id="continent"
            name="continent"
            value={formData.continent}
            onChange={continent =>
              setFormData(prev => ({ ...prev, continent }))
            }
            placeholder="Select continent"
            options={CONTINENT_OPTIONS.map(c => ({ value: c, label: c }))}
          />
        </FormGroup>

        <Button variant="accent" type="submit" loading={loading}>
          Add Country
        </Button>
      </form>
    </AdminFormLayout>
  );
}
