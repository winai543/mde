# Forms & Dialogs

## Contact information

::::: form {id=contact lang=en title="Contact form" submit="Validate" reset="Reset" success-message="Form validated successfully"}
Try entering an email, choosing a topic, and clicking **Validate** to test form validation.

::: email-summary
For questions or feedback, prepare your contact details, choose a topic and write a message. Attachments are optional.
:::

::: input {name=reference type=hidden value=playground}
:::

::: input {name=full-name label="Name" autocomplete=name required=true}
:::

::: input {name=email type=email label="Email" autocomplete=email required=true invalid-error="Enter an email with a username and domain"}
:::

::: input {name=phone type=tel label="Phone number" autocomplete=tel}
:::

:::: select {name=topic label="Topic" required=true}
::: option {value="" label="Choose a topic" disabled=true selected=true}
:::
::: option {value=question label="Question"}
:::
::: option {value=feedback label="Send feedback"}
:::
::::

:::: fieldset {label="Preferred reply channel"}
::: input {type=radio name=reply value=email label="Email" checked=true}
:::
::: input {type=radio name=reply value=phone label="Phone"}
:::
::::

::: textarea {name=message label="Message" required=true rows=4 maxlength=500}
:::

::: input {name=attachment type=file label="Attachment" accept="image/*,.pdf" multiple=true}
:::

::: input {name=terms type=checkbox value=accepted label="Confirm that the information is accurate" required=true}
:::
:::::

## Test API submission with httpbin

This example sends sample text to httpbin and displays the response.

:::: form {id=httpbin lang=en title="HTTP POST test" endpoint="https://httpbin.org/post" method=POST encoding=json submit="Send sample data" success-message="httpbin responded successfully" success-dialog=true success-reset=true}
::: input {name=sample label="Test message" placeholder="mde-form-check" required=true autocomplete=off}
:::
::: input {name=source type=hidden value=mde-playground}
:::
::::

## Additional input types

:::: form {id=preferences title="Sample settings" submit=false reset="Restore defaults"}
::: input {type=search name=query label="Search"}
:::
::: input {type=url name=website label="Website" placeholder="https://example.com"}
:::
::: input {type=password name=password label="Sample password" autocomplete=new-password}
:::
::: input {type=number name=quantity label="Quantity" min=1 max=10 value=2}
:::
::: input {type=range name=volume label="Volume" min=0 max=100 step=5 value=40}
:::
::: input {type=date name=date label="Date"}
:::
::: input {type=time name=time label="Time"}
:::
::: input {type=datetime-local name=appointment label="Appointment date and time"}
:::
::: input {type=month name=month label="Month"}
:::
::: input {type=week name=week label="Week"}
:::
::: input {type=color name=color label="Color" value="#6543d4"}
:::
::::

## Dialogs

:alert[Show notice]{title="Notice" message="The document is ready for review." ok-label="Close"}

:confirm[Test confirmation]{title="Confirm action" message="Do you want to keep these settings?" ok-label="Confirm" cancel-label="Cancel"}

:prompt[Enter project name]{title="Rename project" message="Enter a display name" input-label="Project name" default-value="New project" required=true lang=en ok-label="Save" cancel-label="Cancel"}
