export default function ActivityCard() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 text-2xl font-semibold">
        Recent Activity
      </h2>

      <div className="space-y-5">

        <div>

          <p className="font-medium">
            Sarah Johnson
          </p>

          <p className="text-gray-500">
            Created this meeting.
          </p>

        </div>

        <div>

          <p className="font-medium">
            Mike Chen
          </p>

          <p className="text-gray-500">
            Uploaded agenda.pdf
          </p>

        </div>

        <div>

          <p className="font-medium">
            Emma Wilson
          </p>

          <p className="text-gray-500">
            Accepted invitation.
          </p>

        </div>

      </div>

    </div>
  );
}