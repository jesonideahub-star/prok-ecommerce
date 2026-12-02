import type { Field } from "@/components/admin/entity-manager";

type ContentPage = {
  table: string;
  title: string;
  description: string;
  labelKey?: string;
  singularLabel?: string;
  showStatus?: boolean;
  assignedTo?: string;
  defaults?: Record<string, unknown>;
  fields: Field[];
};

const publishStatuses = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Draft" },
];

const brandPublishStatuses = [
  { value: "published", label: "Published" },
  { value: "draft", label: "Not published" },
];

export const contentPages: Record<string, ContentPage> = {
  "products/categories": {
    table: "categories",
    title: "Product Categories",
    singularLabel: "Product Category",
    description: "Manage the categories available when assigning products.",
    labelKey: "name",
    showStatus: false,
    defaults: { kind: "product", sort_order: 0 },
    fields: [
      { name: "name", label: "Category name", type: "text" },
      { name: "slug", label: "Category slug", type: "text" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  brands: {
    table: "brands",
    title: "Brands",
    description: "Manage brand details and upload brand logos.",
    labelKey: "name",
    assignedTo: "brands",
    defaults: { status: "published", featured: false, sort_order: 0 },
    fields: [
      { name: "name", label: "Brand name", type: "text" },
      { name: "slug", label: "URL slug", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "logo_src", label: "Brand logo", type: "image" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: brandPublishStatuses,
      },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  "homepage/sections": {
    table: "homepage_sections",
    title: "Homepage Sections",
    description: "Edit the homepage section titles, links, images, and visibility.",
    labelKey: "title",
    assignedTo: "homepage",
    defaults: { enabled: true, sort_order: 0 },
    fields: [
      { name: "slug", label: "Section key", type: "text" },
      { name: "title", label: "Title", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "button_label", label: "Button label", type: "text" },
      { name: "button_href", label: "Button link", type: "text" },
      { name: "image_src", label: "Section image", type: "image" },
      { name: "enabled", label: "Show on homepage", type: "checkbox" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  services: {
    table: "services",
    title: "Services",
    description: "Manage service listings displayed on the storefront.",
    labelKey: "name",
    assignedTo: "services",
    defaults: { status: "published", featured: false, sort_order: 0 },
    fields: [
      { name: "name", label: "Service name", type: "text" },
      { name: "slug", label: "URL slug", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "price", label: "Price", type: "number" },
      { name: "image_src", label: "Service image", type: "image" },
      { name: "category", label: "Category", type: "text" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: publishStatuses,
      },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  training: {
    table: "training_courses",
    title: "Barista Training Courses",
    singularLabel: "Course",
    description:
      "Manage the courses shown on the public Barista Training page, including each course image, description, learning outcomes, enrollment link, visibility, and display order.",
    labelKey: "title",
    assignedTo: "training",
    defaults: { status: "published", featured: false, sort_order: 0 },
    fields: [
      { name: "title", label: "Course title", type: "text" },
      { name: "description", label: "Short description", type: "textarea" },
      { name: "category", label: "Category", type: "text" },
      { name: "price", label: "Price", type: "number" },
      { name: "duration", label: "Duration", type: "text" },
      { name: "schedule", label: "Schedule", type: "text" },
      { name: "instructor", label: "Instructor", type: "text" },
      { name: "location", label: "Location", type: "text" },
      { name: "overview", label: "Overview", type: "textarea" },
      { name: "requirements", label: "Requirements", type: "textarea" },
      {
        name: "learning_outcomes",
        label: "Learning outcomes (one per line)",
        type: "textarea",
      },
      { name: "enrollment_href", label: "Enrollment link", type: "text" },
      { name: "contact_info", label: "Contact information", type: "text" },
      { name: "image_src", label: "Course image", type: "image" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: publishStatuses,
      },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  news: {
    table: "news",
    title: "News",
    description: "Publish and edit news articles shown on the storefront.",
    labelKey: "title",
    assignedTo: "news",
    defaults: { status: "published", featured: false, sort_order: 0 },
    fields: [
      { name: "title", label: "Title", type: "text" },
      { name: "tag", label: "Tag", type: "text" },
      { name: "category", label: "Category", type: "text" },
      { name: "author", label: "Author", type: "text" },
      { name: "date_label", label: "Display date", type: "text" },
      { name: "published_at", label: "Publish date", type: "date" },
      { name: "excerpt", label: "Excerpt", type: "textarea" },
      { name: "content", label: "Article content", type: "textarea" },
      { name: "href", label: "Article link", type: "text" },
      { name: "image_src", label: "Article image", type: "image" },
      { name: "alt", label: "Image description", type: "text" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: publishStatuses,
      },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  events: {
    table: "events",
    title: "Events",
    description: "Manage event details, dates, locations, and registration links.",
    labelKey: "title",
    assignedTo: "events",
    defaults: { status: "published", featured: false, sort_order: 0 },
    fields: [
      { name: "title", label: "Event title", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "event_date", label: "Event date", type: "date" },
      { name: "start_time", label: "Start time", type: "text" },
      { name: "end_time", label: "End time", type: "text" },
      { name: "location", label: "Location", type: "text" },
      { name: "category", label: "Category", type: "text" },
      { name: "registration_href", label: "Registration link", type: "text" },
      { name: "image_src", label: "Event image", type: "image" },
      {
        name: "status",
        label: "Status",
        type: "select",
        options: publishStatuses,
      },
      { name: "featured", label: "Featured", type: "checkbox" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
  contact: {
    table: "contact_details",
    title: "Contact Page Details",
    singularLabel: "Contact Detail",
    description:
      "Manage the address, phone numbers, email, office hours, and other details shown on the Contact page.",
    labelKey: "label",
    showStatus: false,
    defaults: { kind: "other", sort_order: 0 },
    fields: [
      { name: "label", label: "Label", type: "text" },
      {
        name: "kind",
        label: "Detail type",
        type: "select",
        options: [
          { value: "address", label: "Address" },
          { value: "phone", label: "Phone" },
          { value: "email", label: "Email" },
          { value: "office_hours", label: "Office hours" },
          { value: "website", label: "Website" },
          { value: "other", label: "Other" },
        ],
      },
      { name: "value", label: "Detail", type: "textarea" },
      { name: "sort_order", label: "Display order", type: "number" },
    ],
  },
};
