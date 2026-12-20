import { useState, useEffect } from "react";
import "../safeher-css/trustedcontacts.css";
import Swal from "sweetalert2";
import Axios from "axios";

function normalizeIndianPhoneNumber(value) {
  const compact = value.trim().replace(/[\s()-]/g, "");
  const digits = compact.startsWith("+91")
    ? compact.slice(3)
    : compact.startsWith("91") && compact.length === 12
      ? compact.slice(2)
      : compact;

  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

function TrustedContacts() {
  const [contacts, setContacts] = useState([]);

  useEffect(() => {
    const usersession = localStorage.getItem("mydata");
    if (!usersession) {
      window.location.href = "/login";
      return;
    }

    const user = JSON.parse(usersession);
    Axios.get(`http://localhost:3000/api/getTrustedContacts/${user.user_id}`, {
      headers: {
        Authorization: `Bearer ${user.token}`,
      },
    })
      .then((response) => {
        setContacts(response.data);
      })
      .catch((error) => {
        console.log(error);
      });
  }, []);

  function handleSubmit() {
    const contactName = document.getElementById("contactName").value.trim();
    const relationship = document.getElementById("relationship").value;
    const phoneNo = document.getElementById("phoneNo").value.trim();
    const email = document.getElementById("email").value.trim();
    const usersession = localStorage.getItem("mydata");
    if (!usersession) {
      Swal.fire({
        icon: "warning",
        title: "Login Required",
        text: "Please login to manage your trusted contacts.",
        confirmButtonColor: "#2f80ed",
      });

      window.location.href = "/login";
      return;
    }
    const user = JSON.parse(usersession);

    // Name validation
    if (contactName === "") {
      Swal.fire({
        icon: "warning",
        title: "Oops!",
        text: "Please enter contact name.",
        confirmButtonColor: "#2f80ed",
      });
      return;
    }

    // Relationship validation
    if (relationship === "") {
      Swal.fire({
        icon: "warning",
        title: "Oops!",
        text: "Please select relationship.",
        confirmButtonColor: "#2f80ed",
      });
      return;
    }

    const normalizedPhoneNo = phoneNo
      ? normalizeIndianPhoneNumber(phoneNo)
      : "";
    if (phoneNo && !normalizedPhoneNo) {
      Swal.fire({
        icon: "warning",
        title: "Invalid Phone Number",
        text: "Enter a valid 10-digit Indian mobile number, optionally with the +91 country code.",
        confirmButtonColor: "#2f80ed",
      });
      return;
    }

    if (email === "") {
      Swal.fire({
        icon: "warning",
        title: "Email Required",
        text: "Please enter the trusted contact's email address.",
        confirmButtonColor: "#2f80ed",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Swal.fire({
        icon: "error",
        title: "Invalid Email Address",
        text: "Please enter a valid email address (e.g., example@gmail.com).",
        confirmButtonColor: "#2f80ed",
      });
      return;
    }

    //send POST reqquest to backend API
    Axios.post(
      "http://localhost:3000/api/addTrustedContact",
      {
        contactName: contactName,
        relationship: relationship,
        phoneNo: normalizedPhoneNo,
        email: email,
      },
      {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      },
    )

      .then((response) => {
        //Add new contact to the list immediately
        setContacts((prevContacts) => [...prevContacts, response.data.contact]);

        //clear form
        document.getElementById("contactName").value = "";
        document.getElementById("relationship").value = "";
        document.getElementById("phoneNo").value = "";
        document.getElementById("email").value = "";

        Swal.fire({
          icon: "success",
          title: "Contact Added!",
          text: response.data.message,
          confirmButtonColor: "#128412",
        });
      })
      .catch((error) => {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: error.response?.data.message || "Something went wrong",
          confirmButtonColor: "#287df5",
        });
      });
  }

  function handleDelete(contactId) {
    const user = JSON.parse(localStorage.getItem("mydata"));
    if (!user || !user.token) {
      window.location.href = "/login";
      return;
    }
    Swal.fire({
      icon: "warning",
      title: "Delete Contact?",
      text: "Are you sure you want to remove this trusted contact?",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#6c757d",
      confirmButtonText: "Yes, Delete",
    }).then((result) => {
      if (result.isConfirmed) {
        Axios.delete(
          `http://localhost:3000/api/deleteTrustedContact/${contactId}`,
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          },
        )
          .then((response) => {
            setContacts((prevContacts) =>
              prevContacts.filter((contact) => contact._id !== contactId),
            );

            Swal.fire({
              icon: "success",
              title: "Deleted!",
              text: response.data.message,
              confirmButtonColor: "#128412",
            });
          })
          .catch((error) => {
            Swal.fire({
              icon: "error",
              title: "Error",
              text:
                error.response?.data?.message ||
                "Something went wrong while deleting the contact.",
              confirmButtonColor: "#287df5",
            });
          });
      }
    });
  }

  function handleEdit(contact) {
    const user = JSON.parse(localStorage.getItem("mydata"));
    if (!user || !user.token) {
      window.location.href = "/login";
      return;
    }
    Swal.fire({
      title: "Edit Trusted Contact",
      width: "500px",

      html: `
      <div style="display: flex; flex-direction: column; gap: 14px; text-align: left;">

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 600;">
            Contact Name
          </label>
          <input
            id="editContactName"
            class="swal2-input"
            placeholder="Enter contact name"
            value="${contact.contactName}"
            style="width: 100%; margin: 0; box-sizing: border-box;"
          />
        </div>

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 600;">
            Relationship
          </label>
          <select
            id="editRelationship"
            class="swal2-select"
            style="width: 100%; margin: 0; box-sizing: border-box;"
          >
            <option value="">Select relationship</option>
            <option value="Mother">Mother</option>
            <option value="Father">Father</option>
            <option value="Husband">Husband</option>
            <option value="Sibling">Sibling</option>
            <option value="Friend">Friend</option>
            <option value="Neighbour">Neighbour</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 600;">
            Phone Number (optional)
          </label>
          <input
            id="editPhoneNo"
            type="tel"
            class="swal2-input"
            placeholder="10-digit Indian mobile number (optional)"
            value="${contact.phoneNo}"
            inputmode="tel"
            style="width: 100%; margin: 0; box-sizing: border-box;"
          />
        </div>

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 600;">
            Email Address
          </label>
          <input
            id="editEmail"
            type="email"
            class="swal2-input"
            placeholder="name@example.com"
            value="${contact.email || ""}"
            required
            style="width: 100%; margin: 0; box-sizing: border-box;"
          />
        </div>

      </div>
    `,

      didOpen: () => {
        document.getElementById("editRelationship").value =
          contact.relationship;
      },

      showCancelButton: true,
      confirmButtonText: "Update Contact",
      cancelButtonText: "Cancel",

      confirmButtonColor: "#2f80ed",
      cancelButtonColor: "#6c757d",

      preConfirm: () => {
        const contactName = document
          .getElementById("editContactName")
          .value.trim();

        const relationship = document.getElementById("editRelationship").value;

        const phoneNo = document.getElementById("editPhoneNo").value.trim();
        const normalizedPhoneNo = phoneNo
          ? normalizeIndianPhoneNumber(phoneNo)
          : "";

        const email = document.getElementById("editEmail").value.trim();

        if (phoneNo && !normalizedPhoneNo) {
          Swal.showValidationMessage(
            "Enter a valid 10-digit Indian mobile number, optionally with the +91 country code.",
          );
          return false;
        }

        if (!email) {
          Swal.showValidationMessage("Please enter an email address.");
          return false;
        }

        if (!contactName) {
          Swal.showValidationMessage("Please enter contact name.");
          return false;
        }

        if (!relationship) {
          Swal.showValidationMessage("Please select relationship.");
          return false;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          Swal.showValidationMessage("Please enter a valid email address.");
          return false;
        }

        return {
          contactName,
          relationship,
          phoneNo: normalizedPhoneNo,
          email,
        };
      },
    }).then((result) => {
      if (result.isConfirmed) {
        Axios.put(
          `http://localhost:3000/api/editTrustedContact/${contact._id}`,
          result.value,
          {
            headers: {
              Authorization: `Bearer ${user.token}`,
            },
          },
        )
          .then((response) => {
            setContacts((prevContacts) =>
              prevContacts.map((item) =>
                item._id === contact._id ? response.data.contact : item,
              ),
            );

            Swal.fire({
              icon: "success",
              title: "Updated!",
              text: response.data.message,
              confirmButtonColor: "#128412",
            });
          })
          .catch((error) => {
            Swal.fire({
              icon: "error",
              title: "Error",
              text:
                error.response?.data?.message ||
                "Something went wrong while updating the contact.",
              confirmButtonColor: "#287df5",
            });
          });
      }
    });
  }

  return (
    <div className="tc-body">
      {/* PAGE HEADER */}
      <section className="tc-page-header">
        <div className="tc-header-overlay"></div>

        <div className="tc-header-content">
          <span className="tc-header-tag">🛡️ Emergency Circle</span>

          <h1>Trusted Contacts</h1>

          <p>Your safety circle, always close to you.</p>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="tc-main">
        <div className="tc-layout">
          {/* LEFT SIDE */}
          <div className="tc-left">
            {/* INTRO CARD */}
            <div className="tc-card tc-intro-card">
              <div className="tc-intro-icon">🛡️</div>

              <div>
                <h2>Your Safety Circle</h2>

                <p>
                  Add people you trust so they can be contacted quickly during
                  an emergency. Your trusted contacts are only notified when you
                  trigger an SOS.
                </p>
              </div>
            </div>

            {/* CONTACT LIST */}
            <div className="tc-card tc-contacts-card">
              <div className="tc-list-header">
                <div>
                  <span className="tc-small-label">EMERGENCY NETWORK</span>

                  <h2>My Trusted Contacts</h2>
                </div>

                <span className="tc-contact-count">
                  {contacts.length}{" "}
                  {contacts.length === 1 ? "contact" : "contacts"}
                </span>
              </div>

              {/* CONTACT 1 */}
              {contacts.length > 0 ? (
                contacts.map((contact) => (
                  <div className="tc-contact-item" key={contact._id}>
                    <div className="tc-avatar">👤</div>

                    <div className="tc-contact-info">
                      <h3>{contact.contactName}</h3>
                      <p>{contact.relationship}</p>
                      <div className="tc-contact-methods">
                        {contact.phoneNo && (
                          <span className="tc-phone">📞 {contact.phoneNo}</span>
                        )}
                        {contact.email ? (
                          <span className="tc-email">✉️ {contact.email}</span>
                        ) : (
                          <span className="tc-no-email">
                            ⚠️ No email (Click Edit to add for SOS emails)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="tc-contact-right">
                      <div className="tc-actions">
                        <button
                          type="button"
                          onClick={() => handleEdit(contact)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(contact._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="tc-empty-contacts">
                  <div className="tc-empty-icon">👥</div>

                  <h4>No Trusted Contacts Added</h4>

                  <p>
                    Add a trusted person who can be contacted during an
                    emergency.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SIDE - ADD CONTACT */}
          <div className="tc-right">
            <div className="tc-card tc-form-card">
              <div className="tc-form-heading">
                <span className="tc-form-icon">+</span>

                <div>
                  <span className="tc-small-label">ADD NEW</span>

                  <h2>Add Trusted Contact</h2>
                </div>
              </div>

              <p className="tc-form-description">
                Add someone you trust to your emergency circle.
              </p>

              {/* NAME */}
              <div className="tc-form-group">
                <label htmlFor="contactName">Contact Name</label>

                <input
                  type="text"
                  id="contactName"
                  placeholder="Enter full name"
                />
              </div>

              {/* RELATIONSHIP */}
              <div className="tc-form-group">
                <label htmlFor="relationship">Relationship</label>

                <select id="relationship">
                  <option value="">Select relationship</option>

                  <option value="Mother">Mother</option>

                  <option value="Father">Father</option>

                  <option value="Husband">Husband</option>

                  <option value="Sibling">Sibling</option>

                  <option value="Friend">Friend</option>

                  <option value="Neighbour">Neighbour</option>

                  <option value="Other">Other</option>
                </select>
              </div>

              {/* PHONE */}
              <div className="tc-form-group">
                <label htmlFor="phoneNo">Phone Number (optional)</label>

                <input
                  type="tel"
                  id="phoneNo"
                  placeholder="10-digit Indian mobile number (optional)"
                  inputMode="tel"
                />
              </div>

              {/* EMAIL */}
              <div className="tc-form-group">
                <label htmlFor="email">Email Address</label>

                <input
                  type="email"
                  id="email"
                  placeholder="name@example.com"
                  required
                />
              </div>

              {/* BUTTON */}
              <button
                type="button"
                className="tc-submit-btn"
                onClick={handleSubmit}
              >
                <span>+</span>
                Add Trusted Contact
              </button>
            </div>
          </div>
        </div>

        {/* SAFETY NOTE */}
        <div className="tc-footnote">
          <div className="tc-footnote-icon">🔒</div>

          <div>
            <strong>Your privacy matters</strong>

            <p>
              Contacts are only alerted when you trigger an SOS. Nobody in your
              circle can see your location or activity otherwise, and you can
              remove or update anyone, anytime.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default TrustedContacts;
