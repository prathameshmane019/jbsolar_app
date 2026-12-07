import { Text, View } from 'react-native';

import { Banner, Button, Card } from '@/components/ui';
import { Field } from '@/components/form-field';

import { MutationError, Section } from '../components/shared';
import type { WorkflowController } from '../useWorkflow';
import { styles } from '../workflow.styles';
import { useTheme } from '@/theme/ThemeProvider';

export function FarmerStep({ w }: { w: WorkflowController }) {
  const { tokens } = useTheme();
  const {
    searchValue,
    setSearchValue,
    farmerSearch,
    farmerForm,
    setFarmerForm,
    farmerRegistration,
    canRegisterFarmer,
    chooseFarmer,
    registerFarmer,
  } = w;

  return (
    <Section
      title="1. Farmer"
      subtitle="Search by Aadhaar to use an existing farmer record or register a new farmer."
    >
      <View style={styles.stepContent}>
        <Field
          label="Farmer Aadhaar number"
          placeholder="Enter 12 digits"
          value={searchValue}
          onChangeText={(value) => setSearchValue(value.replace(/\D/g, '').slice(0, 12))}
          keyboardType="numeric"
          maskSensitive
          helperText={
            searchValue.length > 0 && searchValue.length < 12
              ? `${12 - searchValue.length} more digits needed`
              : searchValue.length === 12
                ? '12 digits entered'
                : undefined
          }
        />
        <Button
          variant="secondary"
          disabled={!/^\d{12}$/.test(searchValue) || farmerSearch.isPending}
          loading={farmerSearch.isPending}
          loadingText="Searching records…"
          onPress={() => farmerSearch.mutate(searchValue.trim())}
        >
          Search Aadhaar records
        </Button>

        {farmerSearch.isError ? (
          <MutationError error={farmerSearch.error} />
        ) : null}

        {farmerSearch.isSuccess && farmerSearch.data.length > 0 ? (
          <View style={styles.stepContent}>
            <Text style={[styles.resultKicker, { color: tokens.colors.textSecondary }]}>MATCHING FARMER RECORDS</Text>
            {farmerSearch.data.map((record) => (
              <Card key={record.id}>
                <View style={styles.matchCopy}>
                  <Text style={[styles.matchName, { color: tokens.colors.textPrimary }]}>{record.fullName}</Text>
                  <Text style={[styles.matchMeta, { color: tokens.colors.textSecondary }]}>
                    {record.customerCode} · {record.mobile}
                  </Text>
                  <Text style={[styles.matchAddress, { color: tokens.colors.textSecondary }]}>
                    {[record.village, record.taluka, record.district].filter(Boolean).join(', ')}
                  </Text>
                </View>
                <Button variant="secondary" onPress={() => chooseFarmer(record)}>
                  Continue with this farmer
                </Button>
              </Card>
            ))}
          </View>
        ) : null}

        {farmerSearch.isSuccess && farmerSearch.data.length === 0 ? (
          <View style={styles.stepContent}>
            <Banner tone="info">
              No farmer was found with this Aadhaar. Enter the details below to register a new
              farmer.
            </Banner>

            <Text style={[styles.formSectionHeader, { color: tokens.colors.textSecondary }]}>
              PERSONAL INFORMATION
            </Text>
            <Field
              label="Full name"
              placeholder="Farmer full legal name"
              value={farmerForm.fullName}
              onChangeText={(value) => setFarmerForm((form) => ({ ...form, fullName: value }))}
            />
            <Field
              label="Mobile number"
              placeholder="10-digit mobile number"
              prefix="+91 "
              value={farmerForm.mobile}
              onChangeText={(value) =>
                setFarmerForm((form) => ({
                  ...form,
                  mobile: value.replace(/\D/g, '').slice(0, 10),
                }))
              }
              keyboardType="numeric"
            />
            <Field
              label="Aadhaar number"
              placeholder="12 digits"
              value={farmerForm.aadhaarNumber ?? ''}
              onChangeText={(value) =>
                setFarmerForm((form) => ({
                  ...form,
                  aadhaarNumber: value.replace(/\D/g, '').slice(0, 12),
                }))
              }
              keyboardType="numeric"
              maskSensitive
            />

            <Text style={[styles.formSectionHeader, { color: tokens.colors.textSecondary }]}>
              FARM / RESIDENCE LOCATION
            </Text>
            <Field
              label="Village"
              placeholder="Village name"
              value={farmerForm.village}
              onChangeText={(value) => setFarmerForm((form) => ({ ...form, village: value }))}
            />
            <Field
              label="Taluka"
              placeholder="Taluka / Tehsil"
              value={farmerForm.taluka}
              onChangeText={(value) => setFarmerForm((form) => ({ ...form, taluka: value }))}
            />
            <Field
              label="District"
              placeholder="District"
              value={farmerForm.district}
              onChangeText={(value) => setFarmerForm((form) => ({ ...form, district: value }))}
            />
            <Field
              label="Address / street"
              placeholder="Plot / survey number / address"
              value={farmerForm.address}
              onChangeText={(value) => setFarmerForm((form) => ({ ...form, address: value }))}
            />

            <MutationError error={farmerRegistration.error} />
            <Button
              disabled={!canRegisterFarmer}
              loading={farmerRegistration.isPending}
              loadingText="Registering farmer…"
              onPress={registerFarmer}
            >
              Register farmer and continue
            </Button>
          </View>
        ) : null}
      </View>
    </Section>
  );
}
